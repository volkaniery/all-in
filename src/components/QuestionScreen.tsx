import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  QUESTION_DURATION_MS,
  QUESTIONS_PER_RUN,
  URGENT_THRESHOLD_MS,
} from '../engine/constants';
import type { GamePhase, RawTriviaQuestion, RoundRecord } from '../engine/types';
import { BailOutControl } from './BailOutControl';
import { CheckIcon, CrossIcon } from './Icons';
import { PixelOutcomeEffects } from './PixelOutcomeEffects';

interface QuestionScreenProps {
  phase: Extract<GamePhase, 'QUESTION' | 'REVEAL'>;
  questionIndex: number;
  question: RawTriviaQuestion;
  balance: number;
  lockedWager: number | null;
  isComebackActive: boolean;
  questionDeadlineAt: number | null;
  latestRound: RoundRecord | null;
  allowBailOut: boolean;
  onSubmitAnswer: (optionIndex: number, autoLocked?: boolean) => void;
  onExpireTimer: () => void;
  onAdvanceNext: () => void;
  onBailOut: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const QuestionScreen: React.FC<QuestionScreenProps> = ({
  phase,
  questionIndex,
  question,
  balance,
  lockedWager,
  isComebackActive,
  questionDeadlineAt,
  latestRound,
  allowBailOut,
  onSubmitAnswer,
  onExpireTimer,
  onAdvanceNext,
  onBailOut,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    questionDeadlineAt ? Math.max(0, questionDeadlineAt - Date.now()) : QUESTION_DURATION_MS,
  );
  const [bailArmed, setBailArmed] = useState(false);

  const selectedRef = useRef<number | null>(null);
  const expiredFiredRef = useRef(false);
  const lastTickSecondRef = useRef<number | null>(null);

  useEffect(() => {
    selectedRef.current = selectedIdx;
  }, [selectedIdx]);

  useEffect(() => {
    setSelectedIdx(null);
    selectedRef.current = null;
    expiredFiredRef.current = false;
    lastTickSecondRef.current = null;
    setBailArmed(false);
  }, [questionIndex, phase]);

  // Wall-clock timer bar: auto-locks selected answer if time expires with a selection
  useEffect(() => {
    if (phase !== 'QUESTION' || questionDeadlineAt === null) return;

    let rafId = 0;

    const updateTimer = () => {
      const msLeft = Math.max(0, questionDeadlineAt - Date.now());
      setRemainingMs(msLeft);

      if (msLeft > 0 && msLeft <= URGENT_THRESHOLD_MS) {
        const secCeil = Math.ceil(msLeft / 1000);
        if (lastTickSecondRef.current !== secCeil) {
          lastTickSecondRef.current = secCeil;
          soundEngine.playCountdownTick();
        }
      }

      if (msLeft <= 0) {
        if (!expiredFiredRef.current) {
          expiredFiredRef.current = true;
          if (selectedRef.current !== null) {
            onSubmitAnswer(selectedRef.current, true);
          } else {
            onExpireTimer();
          }
        }
        return;
      }

      rafId = requestAnimationFrame(updateTimer);
    };

    rafId = requestAnimationFrame(updateTimer);
    return () => cancelAnimationFrame(rafId);
  }, [phase, questionDeadlineAt, onSubmitAnswer, onExpireTimer]);

  // Keyboard shortcuts: A-D / 1-4 select option, Enter confirms or advances
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (phase === 'QUESTION') {
        const key = e.key.toUpperCase();
        const letterIdx = OPTION_LABELS.indexOf(key as (typeof OPTION_LABELS)[number]);
        if (letterIdx >= 0) {
          e.preventDefault();
          soundEngine.playChipTap();
          setSelectedIdx(letterIdx);
          return;
        }
        if (key >= '1' && key <= '4') {
          e.preventDefault();
          soundEngine.playChipTap();
          setSelectedIdx(Number(key) - 1);
          return;
        }
        if (e.key === 'Enter' && selectedRef.current !== null) {
          e.preventDefault();
          onSubmitAnswer(selectedRef.current, false);
        }
      } else if (phase === 'REVEAL' && e.key === 'Enter' && !bailArmed) {
        e.preventDefault();
        onAdvanceNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, bailArmed, onSubmitAnswer, onAdvanceNext]);

  const isReveal = phase === 'REVEAL' && latestRound !== null;
  const progressPct = Math.max(0, Math.min(100, (remainingMs / QUESTION_DURATION_MS) * 100));

  // Green (>50%) -> Yellow (25%..50%) -> Red (<=25%)
  let barColor = 'var(--state-correct)';
  if (progressPct <= 25) {
    barColor = 'var(--state-wrong)';
  } else if (progressPct <= 50) {
    barColor = 'var(--state-warn)';
  }

  const isWinPop =
    isReveal &&
    (latestRound.outcome === 'CORRECT_WAGER' ||
      latestRound.outcome === 'CORRECT_COMEBACK' ||
      latestRound.outcome === 'CORRECT_ZERO');

  const isLossShake =
    isReveal &&
    (latestRound.outcome === 'WRONG' || latestRound.outcome === 'TIMEOUT');

  const isFinalQuestion = questionIndex + 1 >= QUESTIONS_PER_RUN;
  const stakeText = isComebackActive
    ? 'COMEBACK +20'
    : `BET ${(lockedWager ?? 0).toLocaleString()} PTS`;

  let outcomeTag = '';
  let outcomeColor = 'var(--text-primary)';
  if (isReveal && latestRound) {
    if (latestRound.delta > 0) {
      outcomeTag = `+${latestRound.delta.toLocaleString()} PTS`;
      outcomeColor = 'var(--state-correct)';
    } else if (latestRound.delta < 0) {
      outcomeTag = `${latestRound.delta.toLocaleString()} PTS`;
      outcomeColor = 'var(--state-wrong)';
    } else if (latestRound.outcome === 'TIMEOUT') {
      outcomeTag = 'TIME UP';
      outcomeColor = 'var(--state-wrong)';
    } else {
      outcomeTag = '0 PTS';
      outcomeColor =
        latestRound.outcome === 'CORRECT_ZERO'
          ? 'var(--state-correct)'
          : 'var(--state-wrong)';
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-3 sm:px-6 py-3 sm:py-4 animate-stage-in">
      {isReveal && latestRound && (
        <PixelOutcomeEffects
          key={`${latestRound.questionIndex}-${latestRound.outcome}`}
          round={latestRound}
        />
      )}

      {/* Prominent Question Number */}
      <div className="mb-2.5 sm:mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className="font-hud text-sm sm:text-base tracking-[0.05em] uppercase"
          style={{ color: 'var(--text-primary)' }}
        >
          QUESTION {questionIndex + 1} / {QUESTIONS_PER_RUN}
        </span>

        {phase === 'QUESTION' ? (
          <span
            className="font-hud text-[9px] sm:text-[10px] uppercase px-2 py-1 border-2"
            style={{
              backgroundColor: 'var(--cat-accent-tint)',
              borderColor: 'var(--cat-accent)',
              color: 'var(--cat-accent)',
            }}
          >
            {stakeText}
          </span>
        ) : (
          <span
            className="font-hud text-xs sm:text-sm font-bold uppercase"
            style={{ color: outcomeColor }}
          >
            {outcomeTag}
          </span>
        )}
      </div>

      {/* Main Retro Pixel Question Card */}
      <section
        className={`pixel-panel p-4 sm:p-6 ${isLossShake ? 'animate-micro-shake' : ''} ${isWinPop ? 'animate-win-pop' : ''}`}
      >
        <div
          className="inline-block px-2 py-0.5 font-hud text-[9px] sm:text-[10px] tracking-[0.06em] uppercase mb-2.5"
          style={{
            backgroundColor: 'var(--cat-accent)',
            color: 'var(--cat-accent-ink)',
          }}
        >
          {question.category}
        </div>

        <h2
          className="text-lg sm:text-2xl font-semibold leading-snug"
          style={{ color: 'var(--text-primary)' }}
        >
          {question.prompt}
        </h2>

        {/* Moving Color-Shifting Timer Bar Only (Green -> Yellow -> Red) */}
        {phase === 'QUESTION' && (
          <div
            className="mt-3.5 sm:mt-4 h-2.5 w-full border-2 overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-pixel)',
            }}
            aria-label="Time remaining"
          >
            <div
              className="h-full transition-colors duration-200"
              style={{
                width: `${progressPct}%`,
                backgroundColor: barColor,
              }}
            />
          </div>
        )}

        {/* 4 Retro Pixel Answer Buttons */}
        <div className="mt-4 sm:mt-5 space-y-2 sm:space-y-2.5">
          {question.options.map((optionText, idx) => {
            const label = OPTION_LABELS[idx];
            const isSelected = !isReveal && selectedIdx === idx;
            const isCorrectOption = isReveal && latestRound?.correctOption === idx;
            const isSelectedWrong =
              isReveal &&
              latestRound?.selectedOption === idx &&
              latestRound?.correctOption !== idx;
            const isDimmed = isReveal && !isCorrectOption && !isSelectedWrong;

            let bg = 'var(--bg-elevated)';
            let border = 'var(--border-pixel)';
            let shadow = '0 4px 0 rgba(0, 0, 0, 0.55)';
            let badgeBg = 'var(--bg-canvas)';
            let badgeColor = 'var(--text-secondary)';

            if (isSelected) {
              bg = 'var(--cat-accent-tint)';
              border = 'var(--cat-accent)';
              shadow = '0 4px 0 var(--cat-accent-shadow)';
              badgeBg = 'var(--cat-accent)';
              badgeColor = 'var(--cat-accent-ink)';
            } else if (isCorrectOption) {
              bg = 'var(--state-correct-tint)';
              border = 'var(--state-correct)';
              shadow = '0 4px 0 var(--state-correct-shadow)';
              badgeBg = 'var(--state-correct)';
              badgeColor = '#08170D';
            } else if (isSelectedWrong) {
              bg = 'var(--state-wrong-tint)';
              border = 'var(--state-wrong)';
              shadow = '0 4px 0 var(--state-wrong-shadow)';
              badgeBg = 'var(--state-wrong)';
              badgeColor = '#1C0808';
            }

            return (
              <button
                key={label}
                type="button"
                disabled={isReveal}
                onClick={() => {
                  soundEngine.playChipTap();
                  setSelectedIdx(idx);
                }}
                className={`pixel-btn w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left ${
                  isReveal ? 'cursor-default' : 'cursor-pointer'
                } ${isDimmed ? 'opacity-45' : ''}`}
                style={{
                  backgroundColor: bg,
                  borderColor: border,
                  boxShadow: shadow,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="font-hud flex h-6 w-6 shrink-0 items-center justify-center text-[11px]"
                    style={{
                      backgroundColor: badgeBg,
                      color: badgeColor,
                    }}
                  >
                    {label}
                  </span>
                  <span
                    className="text-base sm:text-[17px] font-medium leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {optionText}
                  </span>
                </div>

                {isCorrectOption && (
                  <span className="shrink-0" style={{ color: 'var(--state-correct)' }}>
                    <CheckIcon size={17} />
                  </span>
                )}
                {isSelectedWrong && (
                  <span className="shrink-0" style={{ color: 'var(--state-wrong)' }}>
                    <CrossIcon size={17} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Confirm Button (QUESTION) or Next Question + End Here (REVEAL) */}
        <div className="mt-5 space-y-2.5">
          {phase === 'QUESTION' ? (
            <button
              type="button"
              disabled={selectedIdx === null}
              onClick={() => {
                if (selectedIdx !== null) {
                  onSubmitAnswer(selectedIdx, false);
                }
              }}
              className="pixel-btn pixel-btn-primary w-full py-3.5 px-5 font-hud text-sm tracking-[0.06em] uppercase cursor-pointer"
            >
              CONFIRM
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onAdvanceNext}
                className="pixel-btn pixel-btn-primary w-full py-3.5 px-5 font-hud text-sm tracking-[0.06em] uppercase cursor-pointer"
              >
                {isFinalQuestion ? 'FINISH' : 'NEXT QUESTION'}
              </button>

              {allowBailOut && (
                <BailOutControl
                  balance={balance}
                  onConfirmBailOut={onBailOut}
                  onArmedChange={setBailArmed}
                />
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
};
