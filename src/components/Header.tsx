import React from 'react';
import { LadderMarkIcon, SpeakerMutedIcon, SpeakerOnIcon } from './Icons';

interface HeaderProps {
  editionNumber: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenHelp: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  editionNumber,
  muted,
  onToggleMute,
  onOpenHelp,
}) => {
  const editionStr = `#${String(editionNumber).padStart(3, '0')}`;

  return (
    <header className="w-full pt-2.5 sm:pt-3 pb-1">
      <div className="mx-auto flex h-11 max-w-[540px] items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <LadderMarkIcon size={17} className="shrink-0" />
          <span
            className="font-hud text-[11px] sm:text-xs tracking-[0.04em] uppercase"
            style={{ color: 'var(--text-primary)' }}
          >
            ALL-IN
          </span>
          <span
            className="font-hud text-[9px] sm:text-[10px] shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            {editionStr}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="How to play"
            title="How to play"
            className="pixel-btn pixel-btn-dark flex h-8 w-8 items-center justify-center font-hud text-[10px] cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
          >
            ?
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
            aria-pressed={!muted}
            title={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            className="pixel-btn pixel-btn-dark flex h-8 w-8 items-center justify-center cursor-pointer"
            style={{
              color: muted ? 'var(--text-muted)' : 'var(--text-primary)',
            }}
          >
            {muted ? <SpeakerMutedIcon size={15} /> : <SpeakerOnIcon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
};
