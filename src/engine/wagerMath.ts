import { COMEBACK_PAYOUT } from './constants';
import type { RoundOutcome, WagerPresetChip } from './types';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function sanitizeWager(rawWager: number, balance: number): number {
  if (balance <= 0 || !Number.isFinite(rawWager)) return 0;
  return clamp(Math.round(rawWager), 0, Math.floor(balance));
}

export function computeDefaultWager(balance: number): number {
  if (balance <= 0) return 0;
  return clamp(Math.round(balance * 0.5), 1, Math.floor(balance));
}

/**
 * Computes preset wager chips (0, 25%, 50%, ALL IN) using Math.round clamped to 1..balance.
 * Automatically deduplicates intermediate percentage chips at tiny balances (1 or 2 pts)
 * so every displayed chip represents a distinct integer wager.
 */
export function computePresetChips(balance: number): WagerPresetChip[] {
  const safeBalance = Math.max(0, Math.floor(balance));
  const chips: WagerPresetChip[] = [
    {
      id: 'ZERO',
      label: '0%',
      sublabel: '0 PTS',
      value: 0,
    },
  ];

  if (safeBalance <= 0) {
    return chips;
  }

  const q25 = clamp(Math.round(safeBalance * 0.25), 1, safeBalance);
  const q50 = clamp(Math.round(safeBalance * 0.5), 1, safeBalance);
  const allIn = safeBalance;

  if (q25 < q50 && q25 < allIn) {
    chips.push({
      id: 'PCT_25',
      label: '25%',
      sublabel: `${q25} PTS`,
      value: q25,
    });
  }

  if (q50 < allIn) {
    chips.push({
      id: 'PCT_50',
      label: '50%',
      sublabel: `${q50} PTS`,
      value: q50,
    });
  }

  chips.push({
    id: 'ALL_IN',
    label: 'ALL IN',
    sublabel: `${allIn} PTS`,
    value: allIn,
  });

  return chips;
}

export interface PayoutInput {
  startingBalance: number;
  wager: number;
  isComeback: boolean;
  resolution: 'CORRECT' | 'WRONG' | 'TIMEOUT';
}

export interface PayoutResult {
  delta: number;
  endingBalance: number;
  outcome: RoundOutcome;
}

/**
 * Exact resolution math:
 * - Comeback win (at 0 pts): +10 pts recovery -> endingBalance = 10
 * - Standard win (W > 0): commits W leaving B - W, returns 2W -> endingBalance = B + W
 * - Zero-wager win (W === 0): endingBalance = B, counts as correct
 * - Wrong or Timeout: wager W voided -> endingBalance = B - W (0 during Comeback)
 */
export function resolveRoundPayout(input: PayoutInput): PayoutResult {
  const safeStart = Math.max(0, Math.floor(input.startingBalance));
  const safeWager = input.isComeback ? 0 : sanitizeWager(input.wager, safeStart);

  if (input.resolution === 'CORRECT') {
    if (input.isComeback) {
      return {
        delta: COMEBACK_PAYOUT,
        endingBalance: COMEBACK_PAYOUT,
        outcome: 'CORRECT_COMEBACK',
      };
    }

    if (safeWager === 0) {
      return {
        delta: 0,
        endingBalance: safeStart,
        outcome: 'CORRECT_ZERO',
      };
    }

    return {
      delta: safeWager,
      endingBalance: safeStart + safeWager,
      outcome: 'CORRECT_WAGER',
    };
  }

  const endingBalance = Math.max(0, safeStart - safeWager);
  return {
    delta: safeWager === 0 ? 0 : -safeWager,
    endingBalance,
    outcome: input.resolution === 'TIMEOUT' ? 'TIMEOUT' : 'WRONG',
  };
}
