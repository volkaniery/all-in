import React from 'react';
import type { DifficultyTier } from '../engine/types';

interface DifficultyBadgeProps {
  difficulty: DifficultyTier;
}

export const DifficultyBadge: React.FC<DifficultyBadgeProps> = ({ difficulty }) => {
  const stylesByTier: Record<
    DifficultyTier,
    { color: string; borderColor: string; backgroundColor: string }
  > = {
    EASY: {
      color: 'var(--state-correct)',
      borderColor: 'var(--state-correct-border)',
      backgroundColor: 'var(--state-correct-tint)',
    },
    MEDIUM: {
      color: 'var(--accent-brass)',
      borderColor: 'var(--accent-brass-border)',
      backgroundColor: 'var(--accent-brass-tint)',
    },
    HARD: {
      color: 'var(--state-wrong)',
      borderColor: 'var(--state-wrong-border)',
      backgroundColor: 'var(--state-wrong-tint)',
    },
  };

  const style = stylesByTier[difficulty];

  return (
    <span
      className="font-mono-tabular inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold tracking-[0.08em] uppercase border"
      style={style}
    >
      {difficulty}
    </span>
  );
};
