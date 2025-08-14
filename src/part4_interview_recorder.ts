// src/part4_interview_recorder.ts
import puppeteer, { Browser, Page } from 'puppeteer';

type Logger = { info: Function; warn: Function; error: Function };
type Metrics = { incr: (name: string, v?: number) => void; timer: (name: string) => { end: () => void } };
type Secrets = { get: (k: string) => Promise<string> };

export class InterviewRecorder {
  private browser!: Browser;
  private page!: Page;
  private stopRequested = false;

  constructor(private logger: Logger, private metrics: Metrics, private secrets: Secrets) {}

  async startRecording(meetingUrl: string) {
    const t = this.metrics.timer('interview.recording.total');
    try {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--use-fake-ui-for-media-stream',
          '--use-fake-device-for-media-stream',
        ],
        defaultViewport: { width: 1366, height: 768 },
      });

      this.page = await this.browser.newPage();
      await this.authenticateIfNeeded(this.page);
      await this.page.goto(meetingUrl, { waitUntil: 'networkidle2', timeout: 60000 });

      await this.prepareMedia(this.page);
      await this.beginCapture(this.page);

      const hb = setInterval(() => this.metrics.incr('interview.recording.heartbeat'), 5000);
      await this.watchForDisconnect(this.page, meetingUrl);

      while (!this.stopRequested) {
        await new Promise(r => setTimeout(r, 1000));
      }

      clearInterval(hb);
      await this.endCapture(this.page);
    } catch (e) {
      this.logger.error('recording_failed', e);
      throw e;
    } finally {
      t.end();
      await this.browser?.close();
    }
  }

  requestStop() { this.stopRequested = true; }

  private async authenticateIfNeeded(page: Page) {
    const email = await this.secrets.get('BOT_EMAIL');
    const password = await this.secrets.get('BOT_PASSWORD');
    // Login steps...
  }

  private async prepareMedia(page: Page) {
    // Approve mic permissions...
  }

  private async beginCapture(page: Page) {
    // Start WebRTC capture...
  }

  private async watchForDisconnect(page: Page, url: string) {
    page.on('close', async () => {
      this.metrics.incr('interview.page.closed');
      if (!this.stopRequested) await this.startRecording(url);
    });
  }

  private async endCapture(page: Page) {
    // Flush streams...
  }
}
