import {
  QUESTION_DURATION_MS,
  QUESTIONS_PER_RUN,
  STARTING_BALANCE,
} from './constants';
import { getEditionNumber } from './storage';
import type { DailyRunState, RawTriviaQuestion, RoundRecord } from './types';
import { resolveRoundPayout, sanitizeWager } from './wagerMath';

export type GameAction =
  | { type: 'START_RUN' }
  | { type: 'LOCK_WAGER'; wager: number; nowMs: number }
  | { type: 'ENTER_COMEBACK'; nowMs: number }
  | {
      type: 'SUBMIT_ANSWER';
      selectedOption: number;
      correctOption: number;
      question: RawTriviaQuestion;
      nowMs: number;
      autoLocked?: boolean;
    }
  | {
      type: 'EXPIRE_TIMER';
      correctOption: number;
      question: RawTriviaQuestion;
      nowMs: number;
    }
  | { type: 'ADVANCE_NEXT' }
  | { type: 'BAIL_OUT'; remainingQuestions: RawTriviaQuestion[]; decodeAnswer: (q: RawTriviaQuestion) => number; nowMs: number };

export function createInitialRunState(dateKey: string): DailyRunState {
  return {
    schemaVersion: 1,
    dateKey,
    editionNumber: getEditionNumber(dateKey),
    phase: 'IDLE',
    currentIndex: 0,
    balance: STARTING_BALANCE,
    peakBalance: STARTING_BALANCE,
    lockedWager: null,
    isComebackActive: false,
    questionStartedAt: null,
    questionDeadlineAt: null,
    rounds: [],
    endReason: null,
    completedAt: null,
  };
}

/**
 * Bail Out is strictly allowed ONLY:
 * - After Q1 has been resolved (rounds.length >= 1)
 * - Before Q10 has been resolved (rounds.length < 10)
 * - When balance > 0 (disabled at 0 pts since a free Comeback Round is waiting)
 * - While on REVEAL or WAGER screens (never mid-question)
 */
export function canBailOut(state: DailyRunState): boolean {
  if (state.phase !== 'REVEAL' && state.phase !== 'WAGER') return false;
  if (state.rounds.length < 1) return false;
  if (state.rounds.length >= QUESTIONS_PER_RUN) return false;
  if (state.balance <= 0) return false;
  return true;
}

export function gameReducer(state: DailyRunState, action: GameAction): DailyRunState {
  switch (action.type) {
    case 'START_RUN': {
      if (state.phase !== 'IDLE') return state;
      return {
        ...state,
        phase: 'WAGER',
        currentIndex: 0,
        balance: STARTING_BALANCE,
        peakBalance: STARTING_BALANCE,
        lockedWager: null,
        isComebackActive: false,
      };
    }

    case 'LOCK_WAGER': {
      if (state.phase !== 'WAGER' || state.balance <= 0) return state;
      const lockedWager = sanitizeWager(action.wager, state.balance);
      return {
        ...state,
        phase: 'QUESTION',
        lockedWager,
        isComebackActive: false,
        questionStartedAt: action.nowMs,
        questionDeadlineAt: action.nowMs + QUESTION_DURATION_MS,
      };
    }

    case 'ENTER_COMEBACK': {
      if (state.phase !== 'COMEBACK_READY' || state.balance !== 0) return state;
      return {
        ...state,
        phase: 'QUESTION',
        lockedWager: 0,
        isComebackActive: true,
        questionStartedAt: action.nowMs,
        questionDeadlineAt: action.nowMs + QUESTION_DURATION_MS,
      };
    }

    case 'SUBMIT_ANSWER': {
      if (state.phase !== 'QUESTION') return state;
      if (state.rounds.length > state.currentIndex) return state;

      // Guard: if wall-clock deadline already passed without an auto-locked selection, treat as timeout
      const expired =
        !action.autoLocked &&
        state.questionDeadlineAt !== null &&
        action.nowMs > state.questionDeadlineAt;

      const selected = expired
        ? null
        : Math.max(0, Math.min(3, Math.floor(action.selectedOption)));

      const resolution = expired
        ? 'TIMEOUT'
        : selected === action.correctOption
          ? 'CORRECT'
          : 'WRONG';

      const wager = state.isComebackActive ? 0 : (state.lockedWager ?? 0);
      const payout = resolveRoundPayout({
        startingBalance: state.balance,
        wager,
        isComeback: state.isComebackActive,
        resolution,
      });

      const answeredMs =
        state.questionStartedAt !== null
          ? Math.max(0, Math.min(QUESTION_DURATION_MS, action.nowMs - state.questionStartedAt))
          : null;

      const record: RoundRecord = {
        questionIndex: state.currentIndex,
        questionId: action.question.id,
        category: action.question.category,
        difficulty: action.question.difficulty,
        isComeback: state.isComebackActive,
        startingBalance: state.balance,
        wager,
        selectedOption: selected,
        correctOption: action.correctOption,
        outcome: payout.outcome,
        delta: payout.delta,
        endingBalance: payout.endingBalance,
        answeredMs,
      };

      const nextPeak = Math.max(state.peakBalance, payout.endingBalance);

      return {
        ...state,
        phase: 'REVEAL',
        balance: payout.endingBalance,
        peakBalance: nextPeak,
        lockedWager: null,
        questionStartedAt: null,
        questionDeadlineAt: null,
        rounds: [...state.rounds, record],
      };
    }

    case 'EXPIRE_TIMER': {
      if (state.phase !== 'QUESTION') return state;
      if (state.rounds.length > state.currentIndex) return state;

      const wager = state.isComebackActive ? 0 : (state.lockedWager ?? 0);
      const payout = resolveRoundPayout({
        startingBalance: state.balance,
        wager,
        isComeback: state.isComebackActive,
        resolution: 'TIMEOUT',
      });

      const record: RoundRecord = {
        questionIndex: state.currentIndex,
        questionId: action.question.id,
        category: action.question.category,
        difficulty: action.question.difficulty,
        isComeback: state.isComebackActive,
        startingBalance: state.balance,
        wager,
        selectedOption: null,
        correctOption: action.correctOption,
        outcome: payout.outcome,
        delta: payout.delta,
        endingBalance: payout.endingBalance,
        answeredMs: QUESTION_DURATION_MS,
      };

      const nextPeak = Math.max(state.peakBalance, payout.endingBalance);

      return {
        ...state,
        phase: 'REVEAL',
        balance: payout.endingBalance,
        peakBalance: nextPeak,
        lockedWager: null,
        questionStartedAt: null,
        questionDeadlineAt: null,
        rounds: [...state.rounds, record],
      };
    }

    case 'ADVANCE_NEXT': {
      if (state.phase !== 'REVEAL') return state;

      // Completed all 10 questions
      if (state.rounds.length >= QUESTIONS_PER_RUN) {
        return {
          ...state,
          phase: 'SUMMARY',
          isComebackActive: false,
          endReason: 'COMPLETED',
          completedAt: Date.now(),
        };
      }

      const nextIndex = state.rounds.length;
      if (state.balance === 0) {
        return {
          ...state,
          phase: 'COMEBACK_READY',
          currentIndex: nextIndex,
          isComebackActive: true,
        };
      }

      return {
        ...state,
        phase: 'WAGER',
        currentIndex: nextIndex,
        isComebackActive: false,
      };
    }

    case 'BAIL_OUT': {
      if (!canBailOut(state)) return state;

      const startVoidIndex = state.rounds.length;
      const voidedRecords: RoundRecord[] = [];
      for (let i = startVoidIndex; i < QUESTIONS_PER_RUN; i += 1) {
        const q = action.remainingQuestions[i - startVoidIndex];
        if (!q) continue;
        voidedRecords.push({
          questionIndex: i,
          questionId: q.id,
          category: q.category,
          difficulty: q.difficulty,
          isComeback: false,
          startingBalance: state.balance,
          wager: 0,
          selectedOption: null,
          correctOption: action.decodeAnswer(q),
          outcome: 'VOIDED',
          delta: 0,
          endingBalance: state.balance,
          answeredMs: null,
        });
      }

      return {
        ...state,
        phase: 'SUMMARY',
        lockedWager: null,
        isComebackActive: false,
        questionStartedAt: null,
        questionDeadlineAt: null,
        rounds: [...state.rounds, ...voidedRecords],
        endReason: 'BAILED_OUT',
        completedAt: action.nowMs,
      };
    }

    default:
      return state;
  }
}

/**
 * Hydrates persisted state on page refresh and immediately resolves an expired
 * active question if its 20-second deadline passed while the tab was closed.
 */
export function reconcileHydratedRunState(
  saved: DailyRunState,
  questions: RawTriviaQuestion[],
  decodeAnswer: (q: RawTriviaQuestion) => number,
  nowMs: number = Date.now(),
): DailyRunState {
  if (
    saved.phase === 'QUESTION' &&
    saved.questionDeadlineAt !== null &&
    nowMs >= saved.questionDeadlineAt
  ) {
    const activeQuestion = questions[saved.currentIndex];
    if (activeQuestion) {
      return gameReducer(saved, {
        type: 'EXPIRE_TIMER',
        question: activeQuestion,
        correctOption: decodeAnswer(activeQuestion),
        nowMs,
      });
    }
  }
  return saved;
}
