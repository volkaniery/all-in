export type DifficultyTier = 'EASY' | 'MEDIUM' | 'HARD';

export type GamePhase =
  | 'IDLE'
  | 'WAGER'
  | 'COMEBACK_READY'
  | 'QUESTION'
  | 'REVEAL'
  | 'SUMMARY';

export type RoundOutcome =
  | 'CORRECT_WAGER'
  | 'CORRECT_ZERO'
  | 'CORRECT_COMEBACK'
  | 'WRONG'
  | 'TIMEOUT'
  | 'VOIDED';

export interface RawTriviaQuestion {
  id: string;
  category: string;
  difficulty: DifficultyTier;
  prompt: string;
  options: [string, string, string, string];
  answerToken: string;
  explanation: string;
}

export interface CuratedDailySet {
  dateKey: string;
  questionIds: string[];
}

export interface RoundRecord {
  questionIndex: number;
  questionId: string;
  category: string;
  difficulty: DifficultyTier;
  isComeback: boolean;
  startingBalance: number;
  wager: number;
  selectedOption: number | null;
  correctOption: number;
  outcome: RoundOutcome;
  delta: number;
  endingBalance: number;
  answeredMs: number | null;
}

export type EndReason = 'COMPLETED' | 'BAILED_OUT';

export interface DailyRunState {
  schemaVersion: 1;
  dateKey: string;
  editionNumber: number;
  phase: GamePhase;
  currentIndex: number;
  balance: number;
  peakBalance: number;
  lockedWager: number | null;
  isComebackActive: boolean;
  questionStartedAt: number | null;
  questionDeadlineAt: number | null;
  rounds: RoundRecord[];
  endReason: EndReason | null;
  completedAt: number | null;
}

export interface WagerPresetChip {
  id: 'ZERO' | 'PCT_25' | 'PCT_50' | 'ALL_IN';
  label: string;
  sublabel: string;
  value: number;
}
