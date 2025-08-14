// src/part2_audio_processor.ts
// Intermittent data loss fix: add idempotency + durable write + retries

type Transcription = { id: string; text: string; createdAt: string; hash?: string };
type TranscriptionAPI = { transcribe: (audioData: Buffer) => Promise<Transcription> };
type Storage = {
  save: (t: Transcription) => Promise<{ ok: boolean; version?: number }>;
  getById: (id: string) => Promise<Transcription | null>;
  withTransaction?: <T>(fn: () => Promise<T>) => Promise<T>;
};

export class AudioProcessor {
  constructor(
    private transcriptionAPI: TranscriptionAPI,
    private storage: Storage,
    private opts: { maxRetries?: number; baseDelayMs?: number } = {}
  ) {}

  private contentHash(text: string) {
    let h = 0;
    for (let i = 0; i < text.length; i++) {
      h = Math.imul(31, h) + text.charCodeAt(i) | 0;
    }
    return `h${(h >>> 0).toString(16)}`;
  }

  async processChunk(audioData: Buffer): Promise<string> {
    const transcription = await this.transcriptionAPI.transcribe(audioData);
    const hash = this.contentHash(transcription.text || "");
    const record: Transcription = { ...transcription, hash };

    const maxRetries = this.opts.maxRetries ?? 5;
    const baseDelay = this.opts.baseDelayMs ?? 100;

    const persist = async () => {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const res = await this.storage.save(record);
          if (res?.ok) {
            const saved = await this.storage.getById(record.id);
            if (saved) return record.id;
          }
          throw new Error('Save not durable yet');
        } catch (err) {
          if (attempt === maxRetries) throw err;
          const jitter = Math.floor(Math.random() * 50);
          const delay = baseDelay * Math.pow(2, attempt) + jitter;
          await new Promise(r => setTimeout(r, delay));
        }
      }
      throw new Error('Unreachable');
    };

    if (this.storage.withTransaction) {
      return this.storage.withTransaction(persist);
    }
    return persist();
  }
}
