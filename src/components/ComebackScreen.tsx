import React, { useEffect } from 'react';
import { COMEBACK_PAYOUT, QUESTIONS_PER_RUN } from '../engine/constants';
import type { RawTriviaQuestion } from '../engine/types';

interface ComebackScreenProps {
  questionIndex: number;
  question: RawTriviaQuestion;
  onEnterComeback: () => void;
}

export const ComebackScreen: React.FC<ComebackScreenProps> = ({
  questionIndex,
  question,
  onEnterComeback,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        onEnterComeback();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnterComeback]);

  return (
    <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-3 sm:px-6 py-4 sm:py-5 animate-stage-in">
      <div className="mb-2.5 sm:mb-3 text-center">
        <span
          className="font-hud text-sm sm:text-lg tracking-[0.06em] uppercase"
          style={{ color: 'var(--text-primary)' }}
        >
          QUESTION {questionIndex + 1} / {QUESTIONS_PER_RUN}
        </span>
      </div>

      <section className="pixel-panel p-5 sm:p-7 text-center space-y-5">
        <div>
          <div
            className="font-hud text-[11px] tracking-[0.12em] uppercase"
            style={{ color: 'var(--text-secondary)' }}
          >
            CATEGORY
          </div>
          <h2
            className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: 'var(--cat-accent)' }}
          >
            {question.category}
          </h2>
        </div>

        <div
          className="border-2 px-4 py-3.5"
          style={{
            backgroundColor: 'var(--cat-accent-tint)',
            borderColor: 'var(--cat-accent)',
          }}
        >
          <div
            className="font-hud text-xs uppercase mb-1"
            style={{ color: 'var(--cat-accent)' }}
          >
            COMEBACK ROUND
          </div>
          <p
            className="text-base sm:text-lg font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Answer right to get back in the game with {COMEBACK_PAYOUT} points.
          </p>
        </div>

        <button
          type="button"
          onClick={onEnterComeback}
          className="pixel-btn pixel-btn-primary w-full py-3.5 px-5 font-hud text-sm tracking-[0.06em] uppercase cursor-pointer"
        >
          CONTINUE
        </button>
      </section>
    </main>
  );
};
