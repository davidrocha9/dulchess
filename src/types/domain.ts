export type TimeControlCategory = 'bullet' | 'blitz' | 'rapid' | 'daily' | 'unknown';

export type GameResult = 'win' | 'loss' | 'draw' | 'unknown';

export type PlayerColor = 'white' | 'black';

export type MoveLabel = 'inaccuracy' | 'mistake' | 'blunder' | 'ok';

export type ThemeSetting = 'light' | 'dark' | 'system';
export type ImportWindow = 1 | 2 | 3 | 'all';

export interface ImportedGame {
  id: string;
  username: string;
  opponent: string;
  result: GameResult;
  isRated?: boolean;
  timeControl: TimeControlCategory;
  playedAt: string;
  playerColor: PlayerColor;
  pgn: string;
  initialFen: string;
  playerRating?: number;
}

export interface GameFilters {
  username?: string;
  timeControl?: TimeControlCategory | 'all';
  playerColor?: PlayerColor | 'all';
}

export interface GameListItem extends ImportedGame {
  moveCount: number;
}

export interface GamePaginationOptions {
  page?: number;
  pageSize?: number;
}

export interface PaginatedGames {
  items: GameListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ImportSummary {
  username: string;
  requestedMonths: ImportWindow;
  imported: number;
  skipped: number;
  failed: number;
}

export interface AnalysisOptions {
  movetimeMs: number;
}

export interface MoveAnalysis {
  gameId: string;
  ply: number;
  fenBefore: string;
  playedMoveUci: string;
  bestMoveUci: string;
  playedEvalCp: number;
  bestEvalCp: number;
  deltaCp: number;
  label: MoveLabel;
  pvUci: string[];
}

export interface Puzzle {
  id: string;
  gameId: string;
  sourcePly: number;
  fen: string;
  sideToMove: PlayerColor;
  bestMoveUci: string;
  pvUci: string[];
  difficulty: 'medium' | 'hard';
}

export interface PuzzleGenerationOptions {
  includeInaccuracy?: boolean;
}

export interface PuzzleAttempt {
  id: string;
  puzzleId: string;
  attemptedMoveUci: string;
  correct: boolean;
  attemptedAt: string;
}

export interface TrainingSession {
  id: string;
  puzzleIds: string[];
  size: number;
  currentIndex: number;
  attempts: number;
  correct: number;
}

export interface PuzzleAttemptResult {
  correct: boolean;
  bestMoveUci: string;
  pvUci: string[];
  completed: boolean;
  nextPuzzleId: string | null;
  accuracy: number;
}
