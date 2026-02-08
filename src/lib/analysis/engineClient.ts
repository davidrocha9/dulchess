import type { EngineAnalysisResult, EngineEvent, EngineRequest } from '@/types';

interface PendingRequest {
  resolve: (value: EngineAnalysisResult) => void;
  reject: (reason?: unknown) => void;
}

class EngineClient {
  private worker: Worker | null = null;

  private readyPromise: Promise<void> | null = null;

  private pending = new Map<string, PendingRequest>();

  private progressHandler: ((event: Extract<EngineEvent, { type: 'progress' }>) => void) | null = null;

  async init(): Promise<void> {
    if (this.readyPromise) {
      return this.readyPromise;
    }

    this.worker = new Worker(new URL('../../workers/stockfish.worker.ts', import.meta.url), {
      type: 'module',
    });

    this.readyPromise = new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('Unable to start worker.'));
        return;
      }

      this.worker.onmessage = (event: MessageEvent<EngineEvent>) => {
        const payload = event.data;

        if (payload.type === 'ready') {
          resolve();
          return;
        }

        if (payload.type === 'analysis-result') {
          const pending = this.pending.get(payload.requestId);

          if (pending) {
            this.pending.delete(payload.requestId);
            pending.resolve(payload.result);
          }

          return;
        }

        if (payload.type === 'progress') {
          this.progressHandler?.(payload);
          return;
        }

        if (payload.type === 'error') {
          if (payload.requestId) {
            const pending = this.pending.get(payload.requestId);

            if (pending) {
              this.pending.delete(payload.requestId);
              pending.reject(new Error(payload.message));
            }
          } else {
            reject(new Error(payload.message));
          }
        }
      };

      this.worker.onerror = (error) => {
        reject(error);
      };

      this.post({ type: 'init' });
    });

    return this.readyPromise;
  }

  setProgressHandler(handler: ((event: Extract<EngineEvent, { type: 'progress' }>) => void) | null): void {
    this.progressHandler = handler;
  }

  async analyzePosition(fen: string, movetimeMs: number): Promise<EngineAnalysisResult> {
    await this.init();

    const requestId = crypto.randomUUID();

    return new Promise<EngineAnalysisResult>((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });

      this.post({
        type: 'analyze-position',
        requestId,
        fen,
        movetimeMs,
      });
    });
  }

  stop(): void {
    this.post({ type: 'stop' });
  }

  terminate(): void {
    this.post({ type: 'terminate' });

    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }

    this.pending.clear();
    this.readyPromise = null;
  }

  private post(message: EngineRequest): void {
    this.worker?.postMessage(message);
  }
}

export const engineClient = new EngineClient();
