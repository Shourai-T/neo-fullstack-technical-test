// tests/part2_audio_processor.test.ts
import { AudioProcessor } from '../src/part2_audio_processor';

test('persists transcription even with transient storage failures', async () => {
  const transcriptionAPI = {
    async transcribe(_: Buffer) {
      return { id: 't-123', text: 'hello world', createdAt: new Date().toISOString() };
    }
  };

  let store: any = {};
  let callCount = 0;
  const storage = {
    async save(t: any) {
      callCount++;
      if (callCount % 2 === 1) throw new Error('ECONNRESET');
      store[t.id] = t;
      return { ok: true };
    },
    async getById(id: string) {
      if (Math.random() < 0.3) return null;
      return store[id] || null;
    }
  };

  const proc = new AudioProcessor(transcriptionAPI as any, storage as any, { maxRetries: 6, baseDelayMs: 10 });
  const id = await proc.processChunk(Buffer.from('abc'));
  expect(id).toBe('t-123');
});
