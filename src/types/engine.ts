export interface EngineAnalysisResult {
  bestMoveUci: string;
  pvUci: string[];
  scoreCp: number;
}

export type EngineRequest =
  | { type: 'init' }
  | {
      type: 'analyze-position';
      requestId: string;
      fen: string;
      movetimeMs: number;
    }
  | { type: 'stop' }
  | { type: 'terminate' };

export type EngineEvent =
  | { type: 'ready' }
  | {
      type: 'progress';
      requestId: string;
      depth: number;
      scoreCp: number;
      pvUci: string[];
    }
  | { type: 'analysis-result'; requestId: string; result: EngineAnalysisResult }
  | { type: 'error'; requestId?: string; message: string };
