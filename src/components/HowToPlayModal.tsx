import React, { useEffect } from 'react';
import { COMEBACK_PAYOUT, QUESTIONS_PER_RUN, STARTING_BALANCE } from '../engine/constants';
import { CrossIcon } from './Icons';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 8, 14, 0.78)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="How to play"
    >
      <div
        className="pixel-panel w-full max-w-[420px] max-h-[90dvh] overflow-y-auto p-4 sm:p-6 animate-stage-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b-2" style={{ borderColor: 'var(--border-pixel)' }}>
          <span
            className="font-hud text-xs uppercase"
            style={{ color: 'var(--cat-accent)' }}
          >
            HOW TO PLAY
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close how to play"
            className="pixel-btn pixel-btn-dark flex h-7 w-7 items-center justify-center cursor-pointer"
          >
            <CrossIcon size={13} />
          </button>
        </div>

        <ul
          className="mt-4 space-y-3 text-base leading-snug"
          style={{ color: 'var(--text-primary)' }}
        >
          <li>
            <span className="font-hud text-[10px] mr-2" style={{ color: 'var(--cat-accent)' }}>
              01
            </span>
            Start each day with {STARTING_BALANCE} pts across {QUESTIONS_PER_RUN} questions.
          </li>
          <li>
            <span className="font-hud text-[10px] mr-2" style={{ color: 'var(--cat-accent)' }}>
              02
            </span>
            See the category, bet 0 to all-in, then confirm before the bar runs out.
          </li>
          <li>
            <span className="font-hud text-[10px] mr-2" style={{ color: 'var(--cat-accent)' }}>
              03
            </span>
            Right answers double your bet. Wrong answers lose it.
          </li>
          <li>
            <span className="font-hud text-[10px] mr-2" style={{ color: 'var(--cat-accent)' }}>
              04
            </span>
            Hit 0 pts for a +{COMEBACK_PAYOUT} pt comeback round, or tap END HERE after Q1 to lock your score.
          </li>
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="pixel-btn pixel-btn-primary mt-5 w-full py-3 px-4 font-hud text-[11px] uppercase cursor-pointer"
        >
          GOT IT
        </button>
      </div>
    </div>
  );
};
