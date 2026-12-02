import { describe, expect, it } from 'vitest';
import { decodeQuestionAnswer, getDailyQuestions } from '../../data/dailySelector';
import { createInitialRunState, gameReducer } from '../gameReducer';
import { formatWhatsAppShare } from '../shareFormatter';

describe('shareFormatter', () => {
  const questions = getDailyQuestions('2026-12-02');

  it('formats a full 10/10 completion with bust, comeback, and peak tracking cleanly', () => {
    let state = gameReducer(createInitialRunState('2026-12-02'), { type: 'START_RUN' });

    const plan: Array<{ wager: number; win: boolean }> = [
      { wager: 20, win: true },  // Q1: 40 (🟩)
      { wager: 20, win: true },  // Q2: 60 (🟩)
      { wager: 0, win: true },   // Q3: 60 (🟨)
      { wager: 60, win: false }, // Q4: 0  (🟥)
      { wager: 0, win: true },   // Q5 Comeback: 20 (🟨)
      { wager: 20, win: true },  // Q6: 40 (🟩)
      { wager: 40, win: true },  // Q7: 80 (🟩)
      { wager: 40, win: true },  // Q8: 120 (🟩)
      { wager: 40, win: true },  // Q9: 160 (🟩) -> Peak 160
      { wager: 40, win: false }, // Q10: 120 (🟥)
    ];

    plan.forEach((step, idx) => {
      const q = questions[idx];
      const ans = decodeQuestionAnswer(q);
      if (state.phase === 'COMEBACK_READY') {
        state = gameReducer(state, { type: 'ENTER_COMEBACK', nowMs: idx * 10_000 });
      } else {
        state = gameReducer(state, {
          type: 'LOCK_WAGER',
          wager: step.wager,
          nowMs: idx * 10_000,
        });
      }
      state = gameReducer(state, {
        type: 'SUBMIT_ANSWER',
        selectedOption: step.win ? ans : (ans + 1) % 4,
        correctOption: ans,
        question: q,
        nowMs: idx * 10_000 + 3_000,
      });
      state = gameReducer(state, { type: 'ADVANCE_NEXT' });
    });

    expect(state.phase).toBe('SUMMARY');
    const text = formatWhatsAppShare(state);

    expect(text).toBe(
      [
        '*ALL-IN* #001',
        '2026-12-02 · COMPLETED 10/10',
        '',
        '🟩🟩🟨🟥🟨 🟩🟩🟩🟩🟥',
        '',
        '```',
        'FINAL SCORE   120 pts',
        'PEAK BALANCE  160 pts',
        'ANSWERED      10/10',
        'CORRECT       8/10',
        '```',
      ].join('\n'),
    );
  });

  it('formats an early Bail Out at Q6 with voided black squares', () => {
    let state = gameReducer(createInitialRunState('2026-12-02'), { type: 'START_RUN' });

    const plan: Array<{ wager: number; win: boolean }> = [
      { wager: 20, win: true }, // 40
      { wager: 40, win: true }, // 80
      { wager: 40, win: true }, // 120
      { wager: 30, win: false }, // 90
      { wager: 90, win: true }, // 180
      { wager: 90, win: true }, // 270
    ];

    plan.forEach((step, idx) => {
      const q = questions[idx];
      const ans = decodeQuestionAnswer(q);
      state = gameReducer(state, {
        type: 'LOCK_WAGER',
        wager: step.wager,
        nowMs: idx * 10_000,
      });
      state = gameReducer(state, {
        type: 'SUBMIT_ANSWER',
        selectedOption: step.win ? ans : (ans + 1) % 4,
        correctOption: ans,
        question: q,
        nowMs: idx * 10_000 + 2_000,
      });
      if (idx < plan.length - 1) {
        state = gameReducer(state, { type: 'ADVANCE_NEXT' });
      }
    });

    state = gameReducer(state, {
      type: 'BAIL_OUT',
      remainingQuestions: questions.slice(6),
      decodeAnswer: decodeQuestionAnswer,
      nowMs: 99_000,
    });

    const text = formatWhatsAppShare(state);
    expect(text).toBe(
      [
        '*ALL-IN* #001',
        '2026-12-02 · BAILED OUT @ Q6',
        '',
        '🟩🟩🟩🟥🟩 🟩⬛⬛⬛⬛',
        '',
        '```',
        'FINAL SCORE   270 pts',
        'PEAK BALANCE  270 pts',
        'ANSWERED      6/10',
        'CORRECT       5/6',
        '```',
      ].join('\n'),
    );
  });
});
