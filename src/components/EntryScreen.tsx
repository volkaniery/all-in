import React from 'react';
import { LadderMarkIcon } from './Icons';

interface EntryScreenProps {
  dateKey: string;
  editionNumber: number;
  onStartRun: () => void;
}

export const EntryScreen: React.FC<EntryScreenProps> = ({
  dateKey,
  editionNumber,
  onStartRun,
}) => {
  const editionStr = `#${String(editionNumber).padStart(3, '0')}`;

  return (
    <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col items-center justify-center px-4 sm:px-6 pb-12 animate-stage-in">
      <div className="pixel-panel w-full p-7 sm:p-9 text-center">
        <div className="mb-4 inline-flex items-center justify-center">
          <LadderMarkIcon size={34} />
        </div>

        <div
          className="font-hud text-[11px] tracking-[0.1em] uppercase"
          style={{ color: 'var(--cat-accent)' }}
        >
          DAILY {editionStr} &middot; {dateKey}
        </div>

        <h1
          className="mt-3 font-hud text-3xl sm:text-4xl leading-tight tracking-[0.04em]"
          style={{ color: 'var(--text-primary)' }}
        >
          ALL-IN
        </h1>

        <button
          type="button"
          onClick={onStartRun}
          className="pixel-btn pixel-btn-primary mt-8 w-full py-3.5 px-6 font-hud text-sm tracking-[0.08em] uppercase cursor-pointer"
        >
          PLAY
        </button>
      </div>
    </main>
  );
};
