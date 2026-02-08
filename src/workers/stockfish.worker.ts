/// <reference lib="webworker" />

import { normalizeEngineScore } from '../lib/analysis/classify';
import type { EngineAnalysisResult, EngineEvent, EngineRequest } from '../types';

interface ActiveAnalysis {
  requestId: string;
  bestMoveUci: string;
  pvUci: string[];
  scoreCp: number;
}

const workerScope: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

let engine: Worker | null = null;
let ready = false;
let active: ActiveAnalysis | null = null;
const queue: Array<Extract<EngineRequest, { type: 'analyze-position' }>> = [];

workerScope.onmessage = (event: MessageEvent<EngineRequest>) => {
  const request = event.data;

  if (request.type === 'init') {
    ensureEngine();
    engine?.postMessage('uci');
    engine?.postMessage('isready');
    return;
  }

  if (request.type === 'analyze-position') {
    queue.push(request);
    processQueue();
    return;
  }

  if (request.type === 'stop') {
    engine?.postMessage('stop');
    active = null;
    queue.length = 0;
    return;
  }

  if (request.type === 'terminate') {
    queue.length = 0;
    active = null;
    engine?.terminate();
    engine = null;
    workerScope.close();
  }
};

function ensureEngine(): void {
  if (engine) {
    return;
  }

  engine = new Worker('/engine/stockfish-nnue-16-single.js');

  engine.onmessage = (event: MessageEvent<string>) => {
    const line = String(event.data ?? '').trim();

    if (line.includes('uciok')) {
      engine?.postMessage('isready');
      return;
    }

    if (line.includes('readyok')) {
      ready = true;
      post({ type: 'ready' });
      processQueue();
      return;
    }

    if (line.startsWith('info')) {
      handleInfoLine(line);
      return;
    }

    if (line.startsWith('bestmove')) {
      handleBestmoveLine(line);
    }
  };

  engine.onerror = () => {
    post({ type: 'error', message: 'Stockfish worker crashed.' });
  };
}

function processQueue(): void {
  if (!ready || !engine || active || queue.length === 0) {
    return;
  }

  const next = queue.shift();

  if (!next) {
    return;
  }

  active = {
    requestId: next.requestId,
    bestMoveUci: '',
    pvUci: [],
    scoreCp: 0,
  };

  engine.postMessage(`position fen ${next.fen}`);
  engine.postMessage(`go movetime ${next.movetimeMs}`);
}

function handleInfoLine(line: string): void {
  if (!active) {
    return;
  }

  const depthMatch = /\bdepth\s+(\d+)/.exec(line);
  const scoreMatch = /\bscore\s+(cp|mate)\s+(-?\d+)/.exec(line);
  const pvMatch = /\bpv\s+(.+)$/.exec(line);

  if (scoreMatch) {
    active.scoreCp = normalizeEngineScore(scoreMatch[1] as 'cp' | 'mate', Number(scoreMatch[2]));
  }

  if (pvMatch) {
    active.pvUci = pvMatch[1].trim().split(/\s+/).filter(Boolean);

    if (active.pvUci.length > 0) {
      active.bestMoveUci = active.pvUci[0];
    }
  }

  if (depthMatch) {
    post({
      type: 'progress',
      requestId: active.requestId,
      depth: Number(depthMatch[1]),
      scoreCp: active.scoreCp,
      pvUci: active.pvUci,
    });
  }
}

function handleBestmoveLine(line: string): void {
  if (!active) {
    return;
  }

  const moveMatch = /^bestmove\s+(\S+)/.exec(line);
  const bestMove = moveMatch?.[1] ?? active.bestMoveUci;

  const result: EngineAnalysisResult = {
    bestMoveUci: bestMove,
    pvUci: active.pvUci,
    scoreCp: active.scoreCp,
  };

  post({
    type: 'analysis-result',
    requestId: active.requestId,
    result,
  });

  active = null;

  processQueue();
}

function post(message: EngineEvent): void {
  workerScope.postMessage(message);
}
