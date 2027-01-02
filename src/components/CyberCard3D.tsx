import type { ReactNode } from 'react';

interface CyberCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glowColor?: string;
  onClick?: () => void;
  ariaPressed?: boolean;
  asButton?: boolean;
}

/**
 * Clean flat card container preserving the existing component API without 3D tilt or neon glow effects.
 */
export function CyberCard3D({
  children,
  className = '',
  onClick,
  ariaPressed,
  asButton = false,
}: CyberCard3DProps) {
  const sharedClasses = `relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] transition-colors duration-200 ${className}`;

  if (asButton) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={ariaPressed}
        className={`text-left cursor-pointer hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${sharedClasses}`}
      >
        {children}
      </button>
    );
  }

  return <div className={sharedClasses}>{children}</div>;
}
