import { describe, expect, it } from 'vitest';
import {
  computeDefaultWager,
  computePresetChips,
  resolveRoundPayout,
} from '../wagerMath';

describe('wagerMath', () => {
  it('computes exact preset chips at 20 pts starting balance', () => {
    const chips = computePresetChips(20);
    expect(chips.map((c) => c.value)).toEqual([0, 5, 10, 20]);
  });

  it('computes rounded preset chips at 10 pts post-comeback balance', () => {
    const chips = computePresetChips(10);
    expect(chips.map((c) => c.value)).toEqual([0, 3, 5, 10]);
  });

  it('handles odd balances cleanly via Math.round', () => {
    expect(computePresetChips(7).map((c) => c.value)).toEqual([0, 2, 4, 7]);
    expect(computePresetChips(3).map((c) => c.value)).toEqual([0, 1, 2, 3]);
  });

  it('deduplicates colliding percentage chips at balances of 1 and 2 pts', () => {
    expect(computePresetChips(2).map((c) => c.value)).toEqual([0, 1, 2]);
    expect(computePresetChips(1).map((c) => c.value)).toEqual([0, 1]);
  });

  it('computes default wager as rounded 50% clamped to 1..balance', () => {
    expect(computeDefaultWager(20)).toBe(10);
    expect(computeDefaultWager(1)).toBe(1);
    expect(computeDefaultWager(0)).toBe(0);
  });

  it('doubles wagered stake cleanly on correct answers (B - W + 2W = B + W)', () => {
    const res = resolveRoundPayout({
      startingBalance: 20,
      wager: 15,
      isComeback: false,
      resolution: 'CORRECT',
    });
    expect(res).toEqual({
      delta: 15,
      endingBalance: 35,
      outcome: 'CORRECT_WAGER',
    });
  });

  it('keeps balance unchanged on 0-wager correct answer', () => {
    const res = resolveRoundPayout({
      startingBalance: 20,
      wager: 0,
      isComeback: false,
      resolution: 'CORRECT',
    });
    expect(res).toEqual({
      delta: 0,
      endingBalance: 20,
      outcome: 'CORRECT_ZERO',
    });
  });

  it('awards +20 pts on Comeback correct answer and 0 on Comeback miss', () => {
    expect(
      resolveRoundPayout({
        startingBalance: 0,
        wager: 0,
        isComeback: true,
        resolution: 'CORRECT',
      }),
    ).toEqual({
      delta: 20,
      endingBalance: 20,
      outcome: 'CORRECT_COMEBACK',
    });

    expect(
      resolveRoundPayout({
        startingBalance: 0,
        wager: 0,
        isComeback: true,
        resolution: 'WRONG',
      }),
    ).toEqual({
      delta: 0,
      endingBalance: 0,
      outcome: 'WRONG',
    });
  });

  it('voids wagered points on wrong answer and timeout', () => {
    expect(
      resolveRoundPayout({
        startingBalance: 40,
        wager: 25,
        isComeback: false,
        resolution: 'WRONG',
      }),
    ).toEqual({
      delta: -25,
      endingBalance: 15,
      outcome: 'WRONG',
    });

    expect(
      resolveRoundPayout({
        startingBalance: 40,
        wager: 40,
        isComeback: false,
        resolution: 'TIMEOUT',
      }),
    ).toEqual({
      delta: -40,
      endingBalance: 0,
      outcome: 'TIMEOUT',
    });
  });
});
