import React from 'react';
import type { RoundRecord } from '../engine/types';

interface PixelOutcomeEffectsProps {
  round: RoundRecord;
}

interface ParticleSpec {
  id: number;
  dx: number;
  dy: number;
  size: number;
  delayMs: number;
  color: string;
}

const WIN_PARTICLES: ParticleSpec[] = [
  { id: 1, dx: -110, dy: -68, size: 7, delayMs: 0, color: '#48D678' },
  { id: 2, dx: -78, dy: -94, size: 6, delayMs: 25, color: '#F0C43C' },
  { id: 3, dx: -36, dy: -108, size: 8, delayMs: 10, color: '#F2F0E8' },
  { id: 4, dx: 18, dy: -112, size: 7, delayMs: 30, color: '#48D678' },
  { id: 5, dx: 64, dy: -96, size: 6, delayMs: 15, color: '#F0C43C' },
  { id: 6, dx: 108, dy: -64, size: 8, delayMs: 0, color: '#48D678' },
  { id: 7, dx: -124, dy: -18, size: 6, delayMs: 20, color: '#F0C43C' },
  { id: 8, dx: 126, dy: -14, size: 6, delayMs: 20, color: '#F2F0E8' },
  { id: 9, dx: -92, dy: 34, size: 5, delayMs: 35, color: '#48D678' },
  { id: 10, dx: 96, dy: 32, size: 5, delayMs: 35, color: '#F0C43C' },
  { id: 11, dx: -52, dy: -56, size: 5, delayMs: 45, color: '#48D678' },
  { id: 12, dx: 54, dy: -52, size: 5, delayMs: 45, color: '#F0C43C' },
  { id: 13, dx: -12, dy: -74, size: 6, delayMs: 20, color: '#48D678' },
  { id: 14, dx: 26, dy: -66, size: 6, delayMs: 40, color: '#F2F0E8' },
];

const LOSS_PARTICLES: ParticleSpec[] = [
  { id: 1, dx: -86, dy: 52, size: 7, delayMs: 0, color: '#E85252' },
  { id: 2, dx: -44, dy: 78, size: 6, delayMs: 20, color: '#8F2525' },
  { id: 3, dx: -10, dy: 88, size: 7, delayMs: 10, color: '#E85252' },
  { id: 4, dx: 36, dy: 82, size: 6, delayMs: 25, color: '#8F2525' },
  { id: 5, dx: 82, dy: 56, size: 7, delayMs: 0, color: '#E85252' },
  { id: 6, dx: -106, dy: 20, size: 5, delayMs: 30, color: '#E85252' },
  { id: 7, dx: 104, dy: 22, size: 5, delayMs: 30, color: '#E85252' },
  { id: 8, dx: 12, dy: 64, size: 5, delayMs: 40, color: '#F59E9E' },
];

/**
 * Retro arcade visual burst + floating pixel delta popup + edge vignette flash
 * triggered cleanly on answer resolution.
 */
export const PixelOutcomeEffects: React.FC<PixelOutcomeEffectsProps> = ({ round }) => {
  const isWin =
    round.outcome === 'CORRECT_WAGER' ||
    round.outcome === 'CORRECT_COMEBACK' ||
    round.outcome === 'CORRECT_ZERO';

  const particles = isWin ? WIN_PARTICLES : LOSS_PARTICLES;

  let popupText = '';
  if (isWin) {
    if (round.delta > 0) {
      popupText = `+${round.delta.toLocaleString()} PTS`;
    } else {
      popupText = 'CORRECT';
    }
  } else if (round.outcome === 'TIMEOUT') {
    popupText = round.delta < 0 ? `TIME UP  ${round.delta.toLocaleString()}` : 'TIME UP';
  } else {
    popupText = round.delta < 0 ? `${round.delta.toLocaleString()} PTS` : 'WRONG';
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      aria-hidden="true"
    >
      {/* Retro edge flash overlay */}
      <div
        className="animate-screen-flash absolute inset-0"
        style={{
          boxShadow: isWin
            ? 'inset 0 0 90px rgba(72, 214, 120, 0.28)'
            : 'inset 0 0 110px rgba(232, 82, 82, 0.36)',
        }}
      />

      {/* Centered pixel particle burst + floating arcade score popup */}
      <div className="absolute left-1/2 top-[38%]">
        {particles.map((p) => (
          <div
            key={p.id}
            className="animate-pixel-particle absolute"
            style={
              {
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                animationDelay: `${p.delayMs}ms`,
                '--px-dx': `${p.dx}px`,
                '--px-dy': `${p.dy}px`,
              } as React.CSSProperties
            }
          />
        ))}

        <div
          className={`font-hud whitespace-nowrap text-xl sm:text-2xl font-bold tracking-[0.06em] ${
            isWin ? 'animate-float-up' : 'animate-float-down'
          }`}
          style={{
            color: isWin ? 'var(--state-correct)' : 'var(--state-wrong)',
            textShadow: '0 3px 0 rgba(0, 0, 0, 0.85)',
          }}
        >
          {popupText}
        </div>
      </div>
    </div>
  );
};
