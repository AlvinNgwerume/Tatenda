import { useEffect, useRef, useState } from 'react';

interface ToddlerLoadingScreenProps {
  onComplete: () => void;
}

/**
 * Ambient kinetic preloader inspired by layered parallax portfolios.
 * Displays the oversized "TaTa" display wordmark with a smooth rising ink fill,
 * hairline progress rule, drifting soft horizon glow, and a crisp curtain-lift
 * exit revealing the Floating Parallax Hero underneath.
 */
export default function ToddlerLoadingScreen({ onComplete }: ToddlerLoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [reducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const completedRef = useRef(false);
  const exitStartedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  const beginExit = () => {
    if (exitStartedRef.current) return;
    exitStartedRef.current = true;
    setProgress(100);
    setIsExiting(true);
    schedule(finishOnce, reducedMotion ? 260 : 880);
  };

  useEffect(() => {
    let rafId = 0;
    let pageReady = document.readyState === 'complete';
    let fontReady = !document.fonts;
    let imgReady = false;

    const handleLoad = () => {
      pageReady = true;
    };
    if (!pageReady) {
      window.addEventListener('load', handleLoad, { once: true });
    }

    if (document.fonts) {
      document.fonts.ready.then(() => {
        fontReady = true;
      });
    }

    const heroImg = new Image();
    heroImg.onload = () => {
      imgReady = true;
    };
    heroImg.onerror = () => {
      imgReady = true;
    };
    heroImg.src = '/assets/tatenda-card.jpg';

    const minDurationMs = reducedMotion ? 550 : 2100;
    const hardCapMs = 4500;
    const startTime = performance.now();
    let visualProgress = 0;

    const tick = (now: number) => {
      if (exitStartedRef.current) return;

      const elapsed = now - startTime;
      const assetsReady = (pageReady && fontReady && imgReady) || elapsed >= hardCapMs;
      const timeFraction = Math.min(1, elapsed / minDurationMs);

      // Smooth accelerating curve toward 100
      const easedTime = 1 - Math.pow(1 - timeFraction, 2.15);
      const target = assetsReady ? easedTime * 100 : Math.min(92, easedTime * 100);
      visualProgress += (target - visualProgress) * 0.16;

      if (assetsReady && timeFraction >= 1 && visualProgress > 99.1) {
        beginExit();
        return;
      }

      setProgress(Math.min(assetsReady ? 100 : 92, Math.max(0, visualProgress)));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('load', handleLoad);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const displayPercent = Math.round(progress);
  const formattedPercent = String(displayPercent).padStart(2, '0');
  const clamped = Math.max(0, Math.min(100, progress));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading TaTa, ${displayPercent}%`}
      className="fixed inset-0 z-50 w-screen h-[100svh] overflow-hidden select-none"
      style={{ pointerEvents: isExiting ? 'none' : 'auto' }}
    >
      {/* Main atmospheric curtain that lifts cleanly upward on exit */}
      <div
        className={`relative w-full h-full flex flex-col justify-between bg-gradient-to-b from-[#132030] via-[#1C2F45] to-[#263F5A] text-[#FAF9F5] will-change-transform ${
          reducedMotion
            ? isExiting
              ? 'opacity-0 transition-opacity duration-[250ms]'
              : 'opacity-100'
            : ''
        }`}
        style={
          !reducedMotion
            ? {
                transform: isExiting ? 'translate3d(0, -102%, 0)' : 'translate3d(0, 0, 0)',
                transition: isExiting
                  ? 'transform 820ms cubic-bezier(0.76, 0, 0.24, 1)'
                  : 'none',
              }
            : undefined
        }
      >
        {/* Ambient horizon silhouette + soft cloud mist glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="absolute bottom-[-18%] left-1/2 -translate-x-1/2 w-[110vw] h-[55vh] rounded-full bg-[#7FA7C9]/20 blur-3xl transition-transform duration-700"
            style={{
              transform: `translate(-50%, ${isExiting ? '-18%' : `${12 - clamped * 0.12}%`})`,
            }}
          />
          <div
            className="absolute top-[-20%] right-[-10%] w-[520px] h-[520px] rounded-full bg-[#BBD7EC]/10 blur-3xl"
          />

          {/* Subtle parallax mountain horizon line seated quietly at bottom */}
          <svg
            viewBox="0 0 1440 240"
            preserveAspectRatio="none"
            className="absolute bottom-0 inset-x-0 w-full h-28 sm:h-40 opacity-30"
          >
            <path
              d="M0 165 C180 120, 340 190, 560 132 C760 80, 960 168, 1180 112 C1310 80, 1390 105, 1440 94 L1440 240 L0 240 Z"
              fill="#3F6080"
            />
            <path
              d="M0 198 C240 156, 460 218, 720 174 C980 130, 1180 196, 1440 164 L1440 240 L0 240 Z"
              fill="#111C29"
            />
          </svg>
        </div>

        {/* Top Bar: Quiet monograph label & live tabular readout */}
        <div
          className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-10 pt-8 md:pt-10 flex items-center justify-between transition-opacity duration-300"
          style={{ opacity: isExiting ? 0 : 1 }}
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C8DAEA]">
            Vol 1 · Documentary Monograph
          </span>
          <span className="font-mono text-xs sm:text-sm tabular-nums tracking-widest text-[#E8F1F8]">
            {formattedPercent} / 100
          </span>
        </div>

        {/* Centerpiece: Oversized "TaTa" kinetic wordmark with rising ink fill */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6">
          <div
            className="relative inline-block transition-all duration-500"
            style={{
              transform: isExiting
                ? 'translate3d(0, -32px, 0) scale(0.96)'
                : `translate3d(0, ${(1 - clamped / 100) * 18}px, 0)`,
              opacity: isExiting ? 0 : 1,
            }}
          >
            {/* Base translucent ghost layer */}
            <h1
              aria-hidden="true"
              className="font-display font-medium tracking-[-0.03em] leading-none text-[clamp(5.5rem,20vw,14rem)] text-[#FAF9F5]/16 select-none"
            >
              TaTa
            </h1>

            {/* Crisp clipped foreground layer rising smoothly from bottom to top */}
            <span
              className="font-display font-medium tracking-[-0.03em] leading-none text-[clamp(5.5rem,20vw,14rem)] text-[#FAF9F5] absolute inset-0 select-none will-change-[clip-path]"
              style={{
                clipPath: `inset(${Math.max(0, 100 - clamped)}% 0 0 0)`,
              }}
            >
              TaTa
            </span>
          </div>

          {/* Crisp single hairline progress rule directly beneath TaTa */}
          <div
            className="mt-6 sm:mt-8 w-56 sm:w-72 h-[1px] bg-[#FAF9F5]/20 overflow-hidden transition-opacity duration-300"
            style={{ opacity: isExiting ? 0 : 1 }}
          >
            <div
              className="h-full bg-[#FAF9F5] origin-left will-change-transform"
              style={{ transform: `scaleX(${clamped / 100})` }}
            />
          </div>

          <p
            className="mt-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#B8CDE0] transition-opacity duration-300"
            style={{ opacity: isExiting ? 0 : 0.9 }}
          >
            Tatenda Ngwerume
          </p>
        </div>

        {/* Quiet Footer: Skip control */}
        <div
          className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-10 pb-8 md:pb-10 flex items-center justify-between transition-opacity duration-200"
          style={{ opacity: isExiting ? 0 : 1 }}
        >
          <span className="font-mono text-[11px] text-[#9FB8CE] hidden sm:inline">
            Birth through @3 · 48 Plates
          </span>
          <button
            type="button"
            onClick={beginExit}
            className="ml-auto px-4 py-2 min-h-[40px] text-xs font-medium text-[#E8F1F8] border border-[#FAF9F5]/25 hover:bg-[#FAF9F5]/10 hover:border-[#FAF9F5]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF9F5]"
          >
            Skip
          </button>
        </div>
      </div>

      {/* Subtle trailing bottom shadow band lifting just behind the main curtain for layered depth */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-full bg-[#D8E9F4] -z-10 will-change-transform"
          style={{
            transform: isExiting ? 'translate3d(0, -104%, 0)' : 'translate3d(0, 0, 0)',
            transition: isExiting
              ? 'transform 940ms cubic-bezier(0.76, 0, 0.24, 1) 50ms'
              : 'none',
          }}
        />
      )}
    </div>
  );
}
