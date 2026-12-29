import { useRef, type ReactNode } from 'react';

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
 * Lightweight CSS 3D perspective tilt card driven by DOM refs (zero re-render on pointer move).
 * Automatically stays flat on reduced-motion / touch-only devices.
 */
export function CyberCard3D({
  children,
  className = '',
  maxTilt = 8,
  glowColor = 'rgba(34, 211, 238, 0.24)',
  onClick,
  ariaPressed,
  asButton = false,
}: CyberCard3DProps) {
  const cardRef = useRef<HTMLDivElement | HTMLButtonElement | null>(null);
  const sheenRef = useRef<HTMLSpanElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 2 * maxTilt;
    const rotX = -(py - 0.5) * 2 * maxTilt;

    el.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px)`;

    const sheen = sheenRef.current;
    if (sheen) {
      sheen.style.opacity = '1';
      sheen.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, ${glowColor}, transparent 62%)`;
    }
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (el) {
      el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    }
    const sheen = sheenRef.current;
    if (sheen) {
      sheen.style.opacity = '0';
    }
  };

  const sharedClasses =
    `relative overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform ${className}`;

  if (asButton) {
    return (
      <button
        ref={(node) => {
          cardRef.current = node;
        }}
        type="button"
        onClick={onClick}
        aria-pressed={ariaPressed}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] ${sharedClasses}`}
      >
        <span
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-200"
        />
        {children}
      </button>
    );
  }

  return (
    <div
      ref={(node) => {
        cardRef.current = node;
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={sharedClasses}
    >
      <span
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-200"
      />
      {children}
    </div>
  );
}
