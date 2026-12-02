import React from 'react';
import { QUESTIONS_PER_RUN } from '../engine/constants';
import type { GamePhase, RoundRecord } from '../engine/types';
import { AnimatedNumber } from './AnimatedNumber';

interface ProgressRailProps {
  rounds: RoundRecord[];
  currentIndex: number;
  phase: GamePhase;
  balance: number;
}

export const ProgressRail: React.FC<ProgressRailProps> = ({
  rounds,
  currentIndex,
  phase,
  balance,
}) => {
  if (phase === 'IDLE' || phase === 'SUMMARY') return null;

  return (
    <div className="mx-auto w-full max-w-[540px] px-3 sm:px-6 pt-1.5 sm:pt-2">
      <div className="pixel-panel flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-2">
        {/* 10 crisp pixel squares */}
        <div
          className="flex items-center gap-1 sm:gap-1.5"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={QUESTIONS_PER_RUN}
          aria-valuenow={rounds.filter((r) => r.outcome !== 'VOIDED').length}
          aria-label="10-question progress"
        >
          {Array.from({ length: QUESTIONS_PER_RUN }).map((_, idx) => {
            const record = rounds[idx];
            const isCurrent = !record && idx === currentIndex;

            let bg = 'var(--bg-elevated)';
            let border = 'var(--border-pixel)';

            if (record) {
              switch (record.outcome) {
                case 'CORRECT_WAGER':
                  bg = 'var(--state-correct)';
                  border = 'var(--state-correct)';
                  break;
                case 'CORRECT_ZERO':
                case 'CORRECT_COMEBACK':
                  bg = 'var(--state-warn)';
                  border = 'var(--state-warn)';
                  break;
                case 'WRONG':
                case 'TIMEOUT':
                  bg = 'var(--state-wrong)';
                  border = 'var(--state-wrong)';
                  break;
                case 'VOIDED':
                  bg = 'transparent';
                  border = 'var(--border-pixel)';
                  break;
              }
            } else if (isCurrent) {
              bg = 'var(--cat-accent)';
              border = 'var(--cat-accent)';
            }

            return (
              <div
                key={idx}
                className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 transition-colors duration-150"
                style={{
                  backgroundColor: bg,
                  border: `2px solid ${border}`,
                }}
              />
            );
          })}
        </div>

        {/* Live points */}
        <div className="flex items-baseline gap-1 shrink-0">
          <AnimatedNumber
            value={balance}
            className="text-base sm:text-xl font-bold leading-none"
          />
          <span
            className="font-hud text-[8px] sm:text-[10px] uppercase"
            style={{ color: 'var(--text-secondary)' }}
          >
            PTS
          </span>
        </div>
      </div>
    </div>
  );
};
