import { Suspense, lazy, useEffect, useState, type MutableRefObject } from 'react';

const CyberWorldCanvas = lazy(() =>
  import('./CyberWorldCanvas').then((m) => ({ default: m.CyberWorldCanvas })),
);

interface DeferredCyberWorldProps {
  scrollProgressRef?: MutableRefObject<number>;
  className?: string;
  compact?: boolean;
}

function shouldSkipWebGLForPerformance(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return true;
  if (nav.connection?.effectiveType === 'slow-2g' || nav.connection?.effectiveType === '2g') {
    return true;
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) {
    return true;
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) {
    return true;
  }
  return false;
}

function StaticCyberGlobeFallback({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden ${
        compact ? '' : 'lg:justify-end lg:pr-[12%]'
      }`}
      aria-hidden="true"
    >
      <div className="relative h-72 w-72 sm:h-96 sm:w-96" style={{ perspective: '1000px' }}>
        <div className="absolute inset-8 rounded-full bg-gradient-to-br from-[#0b2545] via-[#091830] to-[#080e1b] border border-[#22d3ee]/45 shadow-[0_0_90px_-10px_rgba(34,211,238,0.5),inset_0_0_50px_rgba(34,211,238,0.22)]" />
        <div className="cyber-orbit-ring-1 absolute inset-0 rounded-full border-2 border-[#22d3ee]/45 shadow-[0_0_24px_rgba(34,211,238,0.32)]" />
        <div className="cyber-orbit-ring-2 absolute inset-4 rounded-full border border-indigo-400/45 shadow-[0_0_20px_rgba(129,140,248,0.28)]" />
        <div className="arena-grid-bg absolute inset-8 rounded-full opacity-65" />
      </div>
    </div>
  );
}

/**
 * Renders an instant CSS holographic globe on frame 1 so Three.js (~285 KB gz)
 * never blocks LCP or first interaction, then upgrades to WebGL during idle time.
 */
export function DeferredCyberWorld({
  scrollProgressRef,
  className = '',
  compact = false,
}: DeferredCyberWorldProps) {
  const [mountWebGL, setMountWebGL] = useState(false);

  useEffect(() => {
    if (shouldSkipWebGLForPerformance()) return;

    let activated = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const activate = () => {
      if (activated) return;
      activated = true;
      setMountWebGL(true);
    };

    // Upgrade early if user actively interacts, otherwise wait for main-thread idle
    const opts: AddEventListenerOptions = { passive: true, once: true };
    window.addEventListener('pointerdown', activate, opts);
    window.addEventListener('keydown', activate, opts);

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(activate, { timeout: 1400 });
    } else {
      timerId = window.setTimeout(activate, 750);
    }

    return () => {
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
      if (idleId !== null && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  if (!mountWebGL) {
    return (
      <div className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`} aria-hidden="true">
        <StaticCyberGlobeFallback compact={compact} />
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`} aria-hidden="true">
          <StaticCyberGlobeFallback compact={compact} />
        </div>
      }
    >
      <CyberWorldCanvas
        scrollProgressRef={scrollProgressRef}
        className={className}
        compact={compact}
      />
    </Suspense>
  );
}
