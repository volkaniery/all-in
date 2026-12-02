import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

interface BailOutControlProps {
  balance: number;
  onConfirmBailOut: () => void;
  onArmedChange?: (armed: boolean) => void;
}

export const BailOutControl: React.FC<BailOutControlProps> = ({
  balance,
  onConfirmBailOut,
  onArmedChange,
}) => {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    onArmedChange?.(armed);
    if (!armed) return;

    const timer = window.setTimeout(() => {
      setArmed(false);
    }, 3800);

    return () => window.clearTimeout(timer);
  }, [armed, onArmedChange]);

  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => {
          soundEngine.playChipTap();
          setArmed(true);
        }}
        className="pixel-btn pixel-btn-dark w-full py-2.5 px-4 font-hud text-xs uppercase cursor-pointer"
        style={{ color: 'var(--state-bail)' }}
      >
        END HERE ({balance.toLocaleString()} PTS)
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 animate-stage-in">
      <button
        type="button"
        onClick={onConfirmBailOut}
        className="pixel-btn flex-1 py-2.5 px-4 font-hud text-xs uppercase cursor-pointer"
        style={{
          backgroundColor: 'var(--state-bail)',
          borderColor: 'var(--state-bail)',
          color: '#0D1017',
          boxShadow: '0 4px 0 #53627A',
        }}
      >
        CONFIRM END ({balance.toLocaleString()} PTS)
      </button>
      <button
        type="button"
        onClick={() => {
          soundEngine.playChipTap();
          setArmed(false);
        }}
        className="pixel-btn pixel-btn-dark py-2.5 px-4 font-hud text-xs uppercase cursor-pointer"
        style={{ color: 'var(--text-secondary)' }}
      >
        CANCEL
      </button>
    </div>
  );
};
