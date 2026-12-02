import { describe, expect, it } from 'vitest';
import { decodeQuestionAnswer, getDailyQuestions } from '../../data/dailySelector';
import {
  canBailOut,
  createInitialRunState,
  gameReducer,
  reconcileHydratedRunState,
} from '../gameReducer';

describe('gameReducer & edge cases', () => {
  const questions = getDailyQuestions('2026-12-02');

  it('blocks Bail Out before Q1 and at 0 pts, and allows it after Q1 when balance > 0', () => {
    let state = createInitialRunState('2026-12-02');
    expect(canBailOut(state)).toBe(false);

    state = gameReducer(state, { type: 'START_RUN' });
    // On Q1 WAGER: 0 answered rounds -> Bail Out forbidden
    expect(canBailOut(state)).toBe(false);

    // Win Q1 with 10 wager -> balance 30
    const q1 = questions[0];
    const q1Ans = decodeQuestionAnswer(q1);
    state = gameReducer(state, { type: 'LOCK_WAGER', wager: 10, nowMs: 1_000 });
    expect(canBailOut(state)).toBe(false); // Forbidden mid-question

    state = gameReducer(state, {
      type: 'SUBMIT_ANSWER',
      selectedOption: q1Ans,
      correctOption: q1Ans,
      question: q1,
      nowMs: 5_000,
    });
    expect(state.balance).toBe(30);
    expect(canBailOut(state)).toBe(true); // Allowed on Q1 REVEAL

    state = gameReducer(state, { type: 'ADVANCE_NEXT' });
    expect(state.phase).toBe('WAGER');
    expect(canBailOut(state)).toBe(true); // Allowed on Q2 WAGER even after seeing Category/Difficulty

    // Now go All-In on Q2 and miss -> balance 0
    const q2 = questions[1];
    const q2Wrong = (decodeQuestionAnswer(q2) + 1) % 4;
    state = gameReducer(state, { type: 'LOCK_WAGER', wager: 30, nowMs: 10_000 });
    state = gameReducer(state, {
      type: 'SUBMIT_ANSWER',
      selectedOption: q2Wrong,
      correctOption: decodeQuestionAnswer(q2),
      question: q2,
      nowMs: 12_000,
    });
    expect(state.balance).toBe(0);
    expect(state.peakBalance).toBe(30);
    expect(canBailOut(state)).toBe(false); // Forbidden at 0 balance
  });

  it('supports repeatable Comeback Rounds (+20 pts) across multiple busts', () => {
    let state = gameReducer(createInitialRunState('2026-12-02'), { type: 'START_RUN' });

    // Q1: Bust 20 -> 0
    const q1 = questions[0];
    state = gameReducer(state, { type: 'LOCK_WAGER', wager: 20, nowMs: 1_000 });
    state = gameReducer(state, {
      type: 'SUBMIT_ANSWER',
      selectedOption: (decodeQuestionAnswer(q1) + 1) % 4,
      correctOption: decodeQuestionAnswer(q1),
      question: q1,
      nowMs: 2_000,
    });
    state = gameReducer(state, { type: 'ADVANCE_NEXT' });
    expect(state.phase).toBe('COMEBACK_READY');
    expect(state.balance).toBe(0);

    // Q2: Win Comeback -> +20
    const q2 = questions[1];
    state = gameReducer(state, { type: 'ENTER_COMEBACK', nowMs: 3_000 });
    state = gameReducer(state, {
      type: 'SUBMIT_ANSWER',
      selectedOption: decodeQuestionAnswer(q2),
      correctOption: decodeQuestionAnswer(q2),
      question: q2,
      nowMs: 4_000,
    });
    expect(state.balance).toBe(20);
    state = gameReducer(state, { type: 'ADVANCE_NEXT' });
    expect(state.phase).toBe('WAGER');

    // Q3: Bust again 20 -> 0
    const q3 = questions[2];
    state = gameReducer(state, { type: 'LOCK_WAGER', wager: 20, nowMs: 5_000 });
    state = gameReducer(state, {
      type: 'SUBMIT_ANSWER',
      selectedOption: (decodeQuestionAnswer(q3) + 1) % 4,
      correctOption: decodeQuestionAnswer(q3),
      question: q3,
      nowMs: 6_000,
    });
    state = gameReducer(state, { type: 'ADVANCE_NEXT' });
    expect(state.phase).toBe('COMEBACK_READY');

    // Q4: Win second Comeback -> +20
    const q4 = questions[3];
    state = gameReducer(state, { type: 'ENTER_COMEBACK', nowMs: 7_000 });
    state = gameReducer(state, {
      type: 'SUBMIT_ANSWER',
      selectedOption: decodeQuestionAnswer(q4),
      correctOption: decodeQuestionAnswer(q4),
      question: q4,
      nowMs: 8_000,
    });
    expect(state.balance).toBe(20);
    expect(state.peakBalance).toBe(20);
  });

  it('auto-locks a selected option when timer expires (autoLocked: true)', () => {
    let state = gameReducer(createInitialRunState('2026-12-02'), { type: 'START_RUN' });
    const q1 = questions[0];
    const ans = decodeQuestionAnswer(q1);
    state = gameReducer(state, { type: 'LOCK_WAGER', wager: 10, nowMs: 10_000 });
    state = gameReducer(state, {
      type: 'SUBMIT_ANSWER',
      selectedOption: ans,
      correctOption: ans,
      question: q1,
      nowMs: 30_200,
      autoLocked: true,
    });
    expect(state.phase).toBe('REVEAL');
    expect(state.balance).toBe(30);
    expect(state.rounds[0].outcome).toBe('CORRECT_WAGER');
  });

  it('auto-expires mid-question state on page reload if 20s deadline has passed', () => {
    let state = gameReducer(createInitialRunState('2026-12-02'), { type: 'START_RUN' });
    state = gameReducer(state, { type: 'LOCK_WAGER', wager: 12, nowMs: 10_000 });
    expect(state.phase).toBe('QUESTION');
    expect(state.questionDeadlineAt).toBe(30_000);

    // Reload at 25_000ms -> still active in QUESTION
    const midReload = reconcileHydratedRunState(
      state,
      questions,
      decodeQuestionAnswer,
      25_000,
    );
    expect(midReload.phase).toBe('QUESTION');
    expect(midReload.balance).toBe(20);

    // Reload at 30_500ms -> immediately resolved as TIMEOUT in REVEAL with 12 pts voided
    const lateReload = reconcileHydratedRunState(
      state,
      questions,
      decodeQuestionAnswer,
      30_500,
    );
    expect(lateReload.phase).toBe('REVEAL');
    expect(lateReload.balance).toBe(8);
    expect(lateReload.rounds[0].outcome).toBe('TIMEOUT');
  });

  it('voids remaining questions and locks score cleanly upon Bail Out', () => {
    let state = gameReducer(createInitialRunState('2026-12-02'), { type: 'START_RUN' });

    // Answer Q1-Q3 all-in correctly: 20 -> 40 -> 80 -> 160
    for (let i = 0; i < 3; i += 1) {
      const q = questions[i];
      state = gameReducer(state, {
        type: 'LOCK_WAGER',
        wager: state.balance,
        nowMs: (i + 1) * 10_000,
      });
      state = gameReducer(state, {
        type: 'SUBMIT_ANSWER',
        selectedOption: decodeQuestionAnswer(q),
        correctOption: decodeQuestionAnswer(q),
        question: q,
        nowMs: (i + 1) * 10_000 + 2_000,
      });
      if (i < 2) {
        state = gameReducer(state, { type: 'ADVANCE_NEXT' });
      }
    }

    expect(state.balance).toBe(160);
    // Bail out on Q3 REVEAL
    state = gameReducer(state, {
      type: 'BAIL_OUT',
      remainingQuestions: questions.slice(3),
      decodeAnswer: decodeQuestionAnswer,
      nowMs: 50_000,
    });

    expect(state.phase).toBe('SUMMARY');
    expect(state.endReason).toBe('BAILED_OUT');
    expect(state.balance).toBe(160);
    expect(state.rounds).toHaveLength(10);
    expect(state.rounds.filter((r) => r.outcome === 'VOIDED')).toHaveLength(7);
  });
});
