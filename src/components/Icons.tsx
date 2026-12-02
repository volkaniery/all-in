import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

export const LadderMarkIcon: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="14" width="16" height="2.25" rx="0.75" fill="var(--text-muted)" />
    <rect x="5" y="9" width="13" height="2.25" rx="0.75" fill="var(--text-secondary)" />
    <rect x="8.5" y="4" width="9.5" height="2.25" rx="0.75" fill="var(--accent-brass)" />
  </svg>
);

export const SpeakerOnIcon: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M9.5 4.5L5.5 7.75H2.75V12.25H5.5L9.5 15.5V4.5Z" />
    <path d="M13 7.5C13.9 8.35 13.9 11.65 13 12.5" />
    <path d="M15.5 5.25C17.25 7.1 17.25 12.9 15.5 14.75" />
  </svg>
);

export const SpeakerMutedIcon: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M9.5 4.5L5.5 7.75H2.75V12.25H5.5L9.5 15.5V4.5Z" />
    <path d="M13.25 8L17.25 12" />
    <path d="M17.25 8L13.25 12" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3.25 8.5L6.5 11.75L12.75 4.75" />
  </svg>
);

export const CrossIcon: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4.25 4.25L11.75 11.75" />
    <path d="M11.75 4.25L4.25 11.75" />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({ className = '', size = 15 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.75V8.25L10.5 9.75" />
  </svg>
);

export const LockIcon: React.FC<IconProps> = ({ className = '', size = 15 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="3.25" y="7.25" width="9.5" height="6.5" rx="1.25" />
    <path d="M5.25 7.25V5.25C5.25 3.73 6.48 2.5 8 2.5C9.52 2.5 10.75 3.73 10.75 5.25V7.25" />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.25" />
    <path d="M3.5 10.5H3C2.45 10.5 2 10.05 2 9.5V3C2 2.45 2.45 2 3 2H9.5C10.05 2 10.5 2.45 10.5 3V3.5" />
  </svg>
);

export const ShareIcon: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M8 2.5V10.5" />
    <path d="M5 5.25L8 2.25L11 5.25" />
    <path d="M3 9.5V12.5C3 13.05 3.45 13.5 4 13.5H12C12.55 13.5 13 13.05 13 12.5V9.5" />
  </svg>
);

export const ComebackArrowIcon: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3 11.5L7.25 7.25L9.75 9.75L13.5 4.75" />
    <path d="M10 4.5H13.5V8" />
  </svg>
);

export const ChevronIcon: React.FC<IconProps & { open?: boolean }> = ({
  className = '',
  size = 14,
  open = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`${className} transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
    aria-hidden="true"
  >
    <path d="M4 6L8 10L12 6" />
  </svg>
);

export const MinusIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3.5 8H12.5" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M8 3.5V12.5" />
    <path d="M3.5 8H12.5" />
  </svg>
);
