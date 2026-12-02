import React, { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { trackGameEvent } from '../engine/analytics';
import { QUESTIONS_PER_RUN } from '../engine/constants';
import {
  computeRunMetrics,
  copyTextToClipboard,
  formatWhatsAppShare,
} from '../engine/shareFormatter';
import {
  formatCountdownHhMmSs,
  getLocalDateKey,
  getMsUntilLocalMidnight,
} from '../engine/storage';
import type { DailyRunState, RoundOutcome } from '../engine/types';
import { AnimatedNumber } from './AnimatedNumber';
import { CheckIcon, CrossIcon, ShareIcon } from './Icons';

interface SummaryScreenProps {
  runState: DailyRunState;
  onStartNewDayRun: (freshDateKey: string) => void;
}

const PixelLedgerCell: React.FC<{ outcome: RoundOutcome }> = ({ outcome }) => {
  let border = 'var(--border-pixel)';
  let bg = 'var(--bg-elevated)';
  let fg = 'var(--text-muted)';

  switch (outcome) {
    case 'CORRECT_WAGER':
      border = 'var(--state-correct)';
      bg = 'var(--state-correct-tint)';
      fg = 'var(--state-correct)';
      break;
    case 'CORRECT_ZERO':
    case 'CORRECT_COMEBACK':
      border = 'var(--state-warn)';
      bg = 'rgba(240, 196, 60, 0.16)';
      fg = 'var(--state-warn)';
      break;
    case 'WRONG':
    case 'TIMEOUT':
      border = 'var(--state-wrong)';
      bg = 'var(--state-wrong-tint)';
      fg = 'var(--state-wrong)';
      break;
    case 'VOIDED':
      border = 'var(--border-pixel)';
      bg = 'transparent';
      fg = 'var(--text-muted)';
      break;
  }

  return (
    <div
      className="flex h-8 w-full items-center justify-center border-2"
      style={{ backgroundColor: bg, borderColor: border, color: fg }}
    >
      {outcome === 'CORRECT_WAGER' && <CheckIcon size={14} />}
      {(outcome === 'CORRECT_ZERO' || outcome === 'CORRECT_COMEBACK') && (
        <div className="h-2.5 w-2.5" style={{ backgroundColor: fg }} />
      )}
      {(outcome === 'WRONG' || outcome === 'TIMEOUT') && <CrossIcon size={14} />}
      {outcome === 'VOIDED' && (
        <div className="h-0.5 w-2.5" style={{ backgroundColor: fg }} />
      )}
    </div>
  );
};

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  runState,
  onStartNewDayRun,
}) => {
  const [copied, setCopied] = useState(false);
  const [midnightMs, setMidnightMs] = useState<number>(() => getMsUntilLocalMidnight());
  const [liveDateKey, setLiveDateKey] = useState<string>(() => getLocalDateKey());

  const metrics = useMemo(() => computeRunMetrics(runState), [runState]);
  const shareText = useMemo(() => formatWhatsAppShare(runState), [runState]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setMidnightMs(getMsUntilLocalMidnight(now));
      setLiveDateKey(getLocalDateKey(now));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareText);
    if (ok) {
      soundEngine.playCopyConfirm();
      trackGameEvent('score_shared', {
        finalScore: metrics.finalScore,
        endReason: runState.endReason ?? 'COMPLETED',
      });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const isNewDayAvailable = liveDateKey !== runState.dateKey;
  const accuracyDenominator = metrics.bailedOut
    ? metrics.answeredCount
    : metrics.totalQuestions;

  const badgeText = metrics.bailedOut
    ? `ENDED @ Q${metrics.answeredCount}`
    : `COMPLETED ${metrics.answeredCount}/${metrics.totalQuestions}`;

  return (
    <main className="mx-auto flex w-full max-w-[500px] flex-1 flex-col justify-center px-3 sm:px-6 py-4 sm:py-6 animate-stage-in">
      <section className="pixel-panel p-4 sm:p-7 text-center space-y-4 sm:space-y-5">
        <div>
          <span
            className="font-hud inline-block border-2 px-2.5 py-1 text-[11px] uppercase"
            style={
              metrics.bailedOut
                ? {
                    borderColor: 'var(--state-bail)',
                    color: 'var(--state-bail)',
                  }
                : {
                    borderColor: 'var(--state-correct)',
                    color: 'var(--state-correct)',
                  }
            }
          >
            {badgeText}
          </span>

          <div className="mt-4 flex items-baseline justify-center gap-2">
            <AnimatedNumber
              value={metrics.finalScore}
              className="text-5xl font-bold leading-none"
            />
            <span
              className="font-hud text-sm uppercase"
              style={{ color: 'var(--cat-accent)' }}
            >
              PTS
            </span>
          </div>
        </div>

        {/* Minimal 2-stat strip (Peak Points stays exclusively in Share output) */}
        <div className="grid grid-cols-2 gap-3">
          <div
            className="border-2 py-2.5 px-3"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-pixel)',
            }}
          >
            <div
              className="font-hud text-[10px] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              ANSWERED
            </div>
            <div className="font-pixel-num text-xl font-bold mt-0.5">
              {metrics.answeredCount}/{metrics.totalQuestions}
            </div>
          </div>

          <div
            className="border-2 py-2.5 px-3"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-pixel)',
            }}
          >
            <div
              className="font-hud text-[10px] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              CORRECT
            </div>
            <div
              className="font-pixel-num text-xl font-bold mt-0.5"
              style={{ color: 'var(--state-correct)' }}
            >
              {metrics.correctCount}/{accuracyDenominator}
            </div>
          </div>
        </div>

        {/* 10-square pixel run strip */}
        <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
          {Array.from({ length: QUESTIONS_PER_RUN }).map((_, idx) => {
            const r = runState.rounds[idx];
            return (
              <PixelLedgerCell
                key={idx}
                outcome={r ? r.outcome : 'VOIDED'}
              />
            );
          })}
        </div>

        {/* Share + Next Ladder / Reset */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="pixel-btn pixel-btn-primary w-full flex items-center justify-center gap-2 py-3.5 px-5 font-hud text-sm tracking-[0.06em] uppercase cursor-pointer"
            style={
              copied
                ? {
                    backgroundColor: 'var(--state-correct)',
                    borderColor: 'var(--state-correct)',
                    boxShadow: '0 4px 0 var(--state-correct-shadow)',
                    color: '#08170D',
                  }
                : undefined
            }
          >
            {copied ? (
              <>
                <CheckIcon size={16} />
                <span>COPIED</span>
              </>
            ) : (
              <>
                <ShareIcon size={16} />
                <span>SHARE</span>
              </>
            )}
          </button>

          {isNewDayAvailable ? (
            <button
              type="button"
              onClick={() => onStartNewDayRun(liveDateKey)}
              className="pixel-btn pixel-btn-dark w-full py-2.5 px-4 font-hud text-xs uppercase cursor-pointer"
              style={{ color: 'var(--cat-accent)' }}
            >
              PLAY NEW RUN
            </button>
          ) : (
            <div
              className="font-hud text-[11px] uppercase pt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              NEXT IN {formatCountdownHhMmSs(midnightMs)}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
