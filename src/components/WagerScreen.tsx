import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { QUESTIONS_PER_RUN } from '../engine/constants';
import type { RawTriviaQuestion } from '../engine/types';
import {
  computeDefaultWager,
  computePresetChips,
  sanitizeWager,
} from '../engine/wagerMath';
import { BailOutControl } from './BailOutControl';
import { MinusIcon, PlusIcon } from './Icons';

interface WagerScreenProps {
  questionIndex: number;
  question: RawTriviaQuestion;
  balance: number;
  allowBailOut: boolean;
  onLockWager: (wager: number) => void;
  onBailOut: () => void;
}

export const WagerScreen: React.FC<WagerScreenProps> = ({
  questionIndex,
  question,
  balance,
  allowBailOut,
  onLockWager,
  onBailOut,
}) => {
  const [wager, setWager] = useState<number>(() => computeDefaultWager(balance));
  const [inputText, setInputText] = useState<string>(() =>
    String(computeDefaultWager(balance)),
  );
  const [bailArmed, setBailArmed] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const def = computeDefaultWager(balance);
    setWager(def);
    setInputText(String(def));
    setBailArmed(false);
  }, [questionIndex, balance]);

  const safeWager = sanitizeWager(wager, balance);
  const chips = useMemo(() => computePresetChips(balance), [balance]);

  const updateWager = (nextRaw: number) => {
    const clamped = sanitizeWager(nextRaw, balance);
    if (clamped !== safeWager) {
      soundEngine.playSliderTick();
    }
    setWager(clamped);
    setInputText(String(clamped));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const isTyping = document.activeElement === inputRef.current;

      if (e.key === 'ArrowLeft' && !isTyping) {
        e.preventDefault();
        updateWager(safeWager - 1);
      } else if (e.key === 'ArrowRight' && !isTyping) {
        e.preventDefault();
        updateWager(safeWager + 1);
      } else if (e.key === 'Enter' && !bailArmed) {
        e.preventDefault();
        onLockWager(safeWager);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
    if (digitsOnly === '') {
      setInputText('');
      setWager(0);
      return;
    }
    const parsed = Number.parseInt(digitsOnly, 10);
    const clamped = sanitizeWager(parsed, balance);
    setWager(clamped);
    setInputText(String(clamped));
  };

  const handleInputBlur = () => {
    setInputText(String(safeWager));
  };

  return (
    <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-3 sm:px-6 py-4 sm:py-5 animate-stage-in">
      {/* Prominent Question Number */}
      <div className="mb-2.5 sm:mb-3 text-center">
        <span
          className="font-hud text-sm sm:text-lg tracking-[0.06em] uppercase"
          style={{ color: 'var(--text-primary)' }}
        >
          QUESTION {questionIndex + 1} / {QUESTIONS_PER_RUN}
        </span>
      </div>

      {/* Category + Minimal Typeable Wager Panel */}
      <section className="pixel-panel p-4 sm:p-7 space-y-5 sm:space-y-6">
        <div className="text-center">
          <div
            className="font-hud text-[9px] sm:text-[10px] tracking-[0.1em] uppercase"
            style={{ color: 'var(--text-secondary)' }}
          >
            CATEGORY
          </div>
          <h2
            className="mt-1.5 text-xl sm:text-3xl font-bold tracking-tight break-words"
            style={{ color: 'var(--cat-accent)' }}
          >
            {question.category}
          </h2>
        </div>

        <div
          className="border-t pt-4 sm:pt-5"
          style={{ borderColor: 'var(--border-pixel)' }}
        >
          <div
            className="mb-3 text-center font-hud text-[9px] sm:text-[10px] tracking-[0.1em] uppercase"
            style={{ color: 'var(--text-secondary)' }}
          >
            BET
          </div>

          <div className="flex items-center justify-center gap-2.5 sm:gap-4">
            <button
              type="button"
              disabled={safeWager <= 0}
              onClick={() => updateWager(safeWager - 1)}
              aria-label="Decrease bet by 1"
              className="pixel-btn pixel-btn-dark flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center cursor-pointer"
            >
              <MinusIcon size={17} />
            </button>

            <div
              onClick={() => inputRef.current?.focus()}
              className="flex items-baseline justify-center gap-1.5 border-2 px-3 sm:px-4 py-2 min-w-[120px] sm:min-w-[144px] cursor-text"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="Bet points"
                value={inputText}
                onFocus={(e) => e.currentTarget.select()}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                className="font-pixel-num w-[72px] sm:w-[88px] bg-transparent text-center text-2xl sm:text-4xl font-bold outline-none"
                style={{ color: 'var(--cat-accent)' }}
              />
              <span
                className="font-hud text-[9px] sm:text-[10px] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                PTS
              </span>
            </div>

            <button
              type="button"
              disabled={safeWager >= balance}
              onClick={() => updateWager(safeWager + 1)}
              aria-label="Increase bet by 1"
              className="pixel-btn pixel-btn-dark flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center cursor-pointer"
            >
              <PlusIcon size={17} />
            </button>
          </div>

          {/* Retro Pixel Preset Bet Buttons (0%, 25%, 50%, ALL IN) */}
          <div
            className="mt-4 grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${chips.length}, minmax(0, 1fr))`,
            }}
          >
            {chips.map((chip) => {
              const active = safeWager === chip.value;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playChipTap();
                    setWager(chip.value);
                    setInputText(String(chip.value));
                  }}
                  className="pixel-btn py-2 px-1 font-hud text-[9px] sm:text-[10px] uppercase cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--cat-accent-tint)',
                          borderColor: 'var(--cat-accent)',
                          color: 'var(--cat-accent)',
                          boxShadow: '0 3px 0 var(--cat-accent-shadow)',
                        }
                      : {
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-pixel)',
                          color: 'var(--text-primary)',
                          boxShadow: '0 3px 0 rgba(0, 0, 0, 0.55)',
                        }
                  }
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => onLockWager(safeWager)}
            className="pixel-btn pixel-btn-primary w-full py-3.5 px-4 font-hud text-xs sm:text-sm tracking-[0.05em] uppercase cursor-pointer"
          >
            {safeWager === balance && balance > 0
              ? `ALL IN · ${safeWager.toLocaleString()} PTS`
              : `BET ${safeWager.toLocaleString()} PTS`}
          </button>

          {allowBailOut && (
            <BailOutControl
              balance={balance}
              onConfirmBailOut={onBailOut}
              onArmedChange={setBailArmed}
            />
          )}
        </div>
      </section>
    </main>
  );
};
