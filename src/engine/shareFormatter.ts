import { QUESTIONS_PER_RUN } from './constants';
import type { DailyRunState, RoundOutcome } from './types';

function outcomeToWhatsAppSquare(outcome: RoundOutcome): string {
  switch (outcome) {
    case 'CORRECT_WAGER':
      return '🟩';
    case 'CORRECT_ZERO':
    case 'CORRECT_COMEBACK':
      return '🟨';
    case 'WRONG':
    case 'TIMEOUT':
      return '🟥';
    case 'VOIDED':
      return '⬛';
  }
}

export function isCorrectOutcome(outcome: RoundOutcome): boolean {
  return (
    outcome === 'CORRECT_WAGER' ||
    outcome === 'CORRECT_ZERO' ||
    outcome === 'CORRECT_COMEBACK'
  );
}

export interface RunSummaryMetrics {
  editionLabel: string;
  statusLabel: string;
  finalScore: number;
  peakBalance: number;
  answeredCount: number;
  correctCount: number;
  totalQuestions: number;
  bailedOut: boolean;
  bailedAtQuestion: number | null;
}

export function computeRunMetrics(state: DailyRunState): RunSummaryMetrics {
  const answeredRounds = state.rounds.filter((r) => r.outcome !== 'VOIDED');
  const answeredCount = answeredRounds.length;
  const correctCount = answeredRounds.filter((r) => isCorrectOutcome(r.outcome)).length;
  const bailedOut = state.endReason === 'BAILED_OUT';
  const editionLabel = `#${String(state.editionNumber).padStart(3, '0')}`;
  const statusLabel = bailedOut
    ? `BAILED OUT @ Q${answeredCount}`
    : `COMPLETED ${answeredCount}/${QUESTIONS_PER_RUN}`;

  return {
    editionLabel,
    statusLabel,
    finalScore: state.balance,
    peakBalance: state.peakBalance,
    answeredCount,
    correctCount,
    totalQuestions: QUESTIONS_PER_RUN,
    bailedOut,
    bailedAtQuestion: bailedOut ? answeredCount : null,
  };
}

/**
 * Formats a crisp WhatsApp-optimized share message:
 * - Bold title & clean run status header
 * - 5 + 5 colored square progress indicator
 * - Compact 21-char-wide monospace stat table (never wraps on 360px mobile bubbles)
 */
export function formatWhatsAppShare(state: DailyRunState): string {
  const metrics = computeRunMetrics(state);

  const squares: string[] = [];
  for (let i = 0; i < QUESTIONS_PER_RUN; i += 1) {
    const round = state.rounds[i];
    squares.push(round ? outcomeToWhatsAppSquare(round.outcome) : '⬛');
  }
  const squareStrip = `${squares.slice(0, 5).join('')} ${squares.slice(5, 10).join('')}`;

  const accuracyDenominator = metrics.bailedOut
    ? metrics.answeredCount
    : metrics.totalQuestions;

  const statLines = [
    `FINAL SCORE   ${metrics.finalScore} pts`,
    `PEAK BALANCE  ${metrics.peakBalance} pts`,
    `ANSWERED      ${metrics.answeredCount}/${metrics.totalQuestions}`,
    `CORRECT       ${metrics.correctCount}/${accuracyDenominator}`,
  ];

  return [
    `*ALL-IN* ${metrics.editionLabel}`,
    `${state.dateKey} · ${metrics.statusLabel}`,
    '',
    squareStrip,
    '',
    '```',
    ...statLines,
    '```',
  ].join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
