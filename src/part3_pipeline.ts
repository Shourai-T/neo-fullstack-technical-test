// src/part3_pipeline.ts
import { TokenBucket } from './utils/rateLimiter';

type Detection = { label: string; score: number };
type DetectResponse = { ok: boolean; detections?: Detection[]; error?: string };
type TranscriptionResponse = { ok: boolean; text: string };

type Http = {
  post: (url: string, body: any, opts?: { timeoutMs?: number }) => Promise<{ status: number; json: () => Promise<any> }>;
};

export class Processor {
  private bucket = new TokenBucket(10, 10);

  constructor(private http: Http, private baseUrl = 'http://localhost:3000') {}

  private splitText(text: string, maxLen = 5000, overlap = 300): string[] {
    if (text.length <= maxLen) return [text];
    const sentences = text.split(/(?<=[.!?])\s+/);
    const chunks: string[] = [];
    let current = '';
    for (const s of sentences) {
      if ((current + ' ' + s).trim().length > maxLen) {
        chunks.push(current.trim());
        current = current.slice(-overlap) + ' ' + s;
      } else {
        current += (current ? ' ' : '') + s;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
  }

  private async transcribe(audioUrl: string): Promise<TranscriptionResponse> {
    const res = await this.http.post(`${this.baseUrl}/api/transcribe`, { url: audioUrl }, { timeoutMs: 30000 });
    const data = await res.json();
    return data as TranscriptionResponse;
  }

  private async detect(text: string): Promise<DetectResponse> {
    await this.bucket.removeToken();
    const res = await this.http.post(`${this.baseUrl}/api/detect`, { text }, { timeoutMs: 15000 });
    if (res.status === 429) {
      await new Promise(r => setTimeout(r, 2000));
      return this.detect(text);
    }
    const data = await res.json();
    return data as DetectResponse;
  }

  async processAudioFile(audioUrl: string) {
    const tx = await this.transcribe(audioUrl);
    if (!tx.ok) {
      return { ok: false, error: 'TRANSCRIPTION_FAILED' };
    }
    const chunks = this.splitText(tx.text, 5000, 300);
    const results: { index: number; ok: boolean; detections?: Detection[]; error?: string }[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const text = chunks[i];
      try {
        let attempts = 0, maxAttempts = 3;
        while (true) {
          attempts++;
          const det = await this.detect(text ?? '');
          if (det.ok) {
            if (det.detections !== undefined) {
              results.push({ index: i, ok: true, detections: det.detections });
            } else {
              results.push({ index: i, ok: true });
            }
            break;
          } else if (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, attempts * 500));
            continue;
          } else {
            results.push({ index: i, ok: false, error: det.error || 'DETECT_FAILED' });
            break;
          }
        }
      } catch (e: any) {
        results.push({ index: i, ok: false, error: e?.message || 'EXCEPTION' });
      }
    }

    const summary = {
      ok: results.every(r => r.ok),
      chunkCount: chunks.length,
      successCount: results.filter(r => r.ok).length,
      failureCount: results.filter(r => !r.ok).length,
      results,
    };
    return summary;
  }
}
