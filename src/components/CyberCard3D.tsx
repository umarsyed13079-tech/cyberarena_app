import { useEffect, useRef, type ReactNode } from 'react';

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
 * Caches card geometry on pointerenter and coalesces style writes in rAF to prevent forced reflows.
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
  const rectRef = useRef<DOMRect | null>(null);
  const reducedMotionRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotionRef.current) return;
    const el = cardRef.current;
    if (el) {
      rectRef.current = el.getBoundingClientRect();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || reducedMotionRef.current) return;
    const el = cardRef.current;
    if (!el) return;

    if (!rectRef.current) {
      rectRef.current = el.getBoundingClientRect();
    }

    pointerPosRef.current = { x: e.clientX, y: e.clientY };
    if (rafRef.current !== null) return;

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const target = cardRef.current;
      const rect = rectRef.current;
      const pos = pointerPosRef.current;
      if (!target || !rect || !pos || rect.width === 0 || rect.height === 0) return;

      const px = (pos.x - rect.left) / rect.width;
      const py = (pos.y - rect.top) / rect.height;
      const rotY = (px - 0.5) * 2 * maxTilt;
      const rotX = -(py - 0.5) * 2 * maxTilt;

      target.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px)`;

      const sheen = sheenRef.current;
      if (sheen) {
        sheen.style.opacity = '1';
        sheen.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, ${glowColor}, transparent 62%)`;
      }
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rectRef.current = null;
    pointerPosRef.current = null;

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
        onPointerEnter={handlePointerEnter}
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
      onPointerEnter={handlePointerEnter}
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
