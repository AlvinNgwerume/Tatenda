import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface ToddlerLoadingScreenProps {
  onComplete: () => void;
}

/**
 * Full-screen light blue loading overlay featuring an animated toddler boy
 * running across the screen as progress advances smoothly from 0 to 100%.
 */
export default function ToddlerLoadingScreen({ onComplete }: ToddlerLoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);
  const completedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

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

    // Preload the primary hero card portrait so the 3D sphere opens crisply
    const heroImg = new Image();
    heroImg.onload = () => {
      imgReady = true;
    };
    heroImg.onerror = () => {
      imgReady = true;
    };
    heroImg.src = '/assets/tatenda-card.jpg';

    // Run smoothly across ~3.1s (never stalls even if an asset lags past 5s)
    const minDurationMs = 3100;
    const hardCapMs = 5200;
    const startTime = performance.now();
    let visualProgress = 0;

    const finishLoading = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      setProgress(100);
      setIsFinishing(true);
      // Brief joyful pause at 100% before lifting the screen
      finishTimerRef.current = window.setTimeout(() => {
        onCompleteRef.current();
      }, 360);
    };

    const tick = (now: number) => {
      if (completedRef.current) return;

      const elapsed = now - startTime;
      const assetsReady = (pageReady && fontReady && imgReady) || elapsed >= hardCapMs;
      const timeFraction = Math.min(1, elapsed / minDurationMs);

      // Gentle easing curve so the toddler builds momentum, cruises steadily, and sprints to 100
      const easedTime =
        timeFraction < 0.15
          ? (timeFraction / 0.15) * 0.12
          : 0.12 + ((timeFraction - 0.15) / 0.85) * 0.88;

      const target = assetsReady ? easedTime * 100 : Math.min(92, easedTime * 100);
      visualProgress += (target - visualProgress) * 0.14;

      if (assetsReady && timeFraction >= 1 && visualProgress > 99.1) {
        finishLoading();
        return;
      }

      setProgress(Math.min(assetsReady ? 100 : 92, Math.max(visualProgress, 0)));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
      window.removeEventListener('load', handleLoad);
    };
  }, []);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setProgress(100);
    setIsFinishing(true);
    finishTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 120);
  };

  const displayPercent = Math.round(progress);
  // Keep runner cleanly inside the horizontal track from edge to edge
  const clampedTrack = Math.min(100, Math.max(0, progress));

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={`Loading Tatenda Ngwerume monograph, ${displayPercent}%`}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none bg-gradient-to-b from-[#BCE3FA] via-[#D8EFFC] to-[#EDF7FE] text-[#14324A]"
    >
      {/* Subtle drifting sky clouds in parallax */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Soft sunlit upper glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] rounded-full bg-white/40 blur-3xl" />

        {/* Cloud layer 1 - far & slow */}
        <svg
          viewBox="0 0 220 74"
          className="absolute top-[13%] left-[8%] w-36 sm:w-48 text-white/75 animate-cloud-slow"
          fill="currentColor"
        >
          <path d="M40 66h140c20 0 34-12 34-26 0-15-13-26-29-26-3 0-6 0-9 1C170 6 157 0 142 0c-19 0-35 12-40 28-4-2-9-3-14-3-17 0-31 11-35 26-3-1-6-1-9-1-15 0-27 8-27 16z" />
        </svg>

        <svg
          viewBox="0 0 260 84"
          className="absolute top-[24%] right-[6%] w-44 sm:w-60 text-white/65 animate-cloud-medium"
          fill="currentColor"
        >
          <path d="M36 74h188c21 0 36-13 36-28 0-16-14-28-31-28-4 0-8 1-11 2-8-12-23-20-40-20-21 0-39 13-45 31-5-3-12-5-19-5-20 0-37 13-41 30-4-1-8-2-12-2-15 0-25 9-25 20z" />
        </svg>

        <svg
          viewBox="0 0 180 60"
          className="absolute top-[38%] left-[26%] w-28 sm:w-40 text-white/55 animate-cloud-fast"
          fill="currentColor"
        >
          <path d="M26 54h128c15 0 26-9 26-20 0-11-10-20-22-20-3 0-5 0-8 1C144 6 132 0 118 0c-16 0-29 9-33 22-4-2-9-3-14-3-14 0-26 9-29 21-3-1-5-1-8-1-11 0-20 7-20 15z" />
        </svg>

        <svg
          viewBox="0 0 200 66"
          className="absolute top-[18%] left-[56%] w-32 sm:w-44 text-white/60 animate-cloud-fast"
          style={{ animationDelay: '-4s' }}
          fill="currentColor"
        >
          <path d="M30 58h140c17 0 30-10 30-23 0-12-11-22-25-22-3 0-6 1-9 2-7-9-19-15-32-15-17 0-31 10-36 24-4-2-9-3-14-3-16 0-29 10-33 23-3-1-6-1-9-1-12 0-22 7-22 15z" />
        </svg>
      </div>

      {/* Top quiet brand header */}
      <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 md:px-10 pt-8 md:pt-12 flex items-center justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#2B5475]">
            Vol 1 · Documentary Monograph
          </p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-[#14324A] mt-1">
            Tatenda Ngwerume
          </h1>
        </div>
        <p className="font-mono text-2xl sm:text-4xl md:text-5xl font-medium tabular-nums text-[#14324A]">
          {displayPercent}%
        </p>
      </div>

      {/* Center Runner Stage: Toddler boy running horizontally from 0 to 100 */}
      <div className="relative z-10 w-full flex-1 flex flex-col justify-center px-6 md:px-10">
        <div className="relative w-full max-w-[1200px] mx-auto">
          {/* Running lane containing the animated toddler positioned by progress */}
          <div className="relative w-full h-36 sm:h-44 overflow-visible">
            {/* The runner container slides smoothly edge-to-edge along the progress rail */}
            <div
              className="absolute bottom-0 left-0 will-change-transform"
              style={{
                width: '100%',
                transform: `translate3d(${clampedTrack}%, 0, 0)`,
              }}
            >
              {/* Exact compositor-only edge alignment: flush left at 0%, centered at 50%, flush right at 100% */}
              <div
                className="relative w-[108px] sm:w-[132px] h-[126px] sm:h-[152px]"
                style={{
                  transform: `translate3d(-${clampedTrack}%, 0, 0)`,
                }}
              >
                {/* Ground contact shadow pulsing with the stride */}
                <div
                  aria-hidden="true"
                  className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-16 sm:w-20 h-3 rounded-full bg-[#1E4E79]/18 ${
                    isFinishing ? 'scale-75' : 'animate-toddler-shadow'
                  }`}
                />

                {/* Soft speed dust puffs trailing behind his sneakers */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 60 28"
                  className="absolute bottom-1 -left-8 sm:-left-10 w-12 sm:w-14 h-6 text-white/85 pointer-events-none"
                  fill="currentColor"
                >
                  <circle cx="44" cy="18" r="6" className="animate-puff-1" />
                  <circle cx="28" cy="14" r="4.5" className="animate-puff-2" />
                  <circle cx="14" cy="19" r="3.2" className="animate-puff-3" />
                </svg>

                {/* Animated Toddler Boy Character (clean storybook illustration) */}
                <svg
                  viewBox="0 0 120 144"
                  role="img"
                  aria-label="Animated toddler boy running across the screen"
                  className={`w-full h-full overflow-visible ${
                    isFinishing ? 'animate-toddler-hop' : 'animate-toddler-bob'
                  }`}
                >
                  {/* Back Arm (swinging opposite to front leg) */}
                  <g
                    className={isFinishing ? '' : 'animate-arm-back'}
                    style={{ transformBox: 'view-box', transformOrigin: '60px 66px' }}
                  >
                    <path
                      d="M58 67 L44 82 L37 78"
                      fill="none"
                      stroke="#553219"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="36" cy="77" r="4.5" fill="#553219" />
                    {/* Short sleeve cuff */}
                    <path
                      d="M58 67 L49 76"
                      fill="none"
                      stroke="#E9E4D8"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Back Leg */}
                  <g
                    className={isFinishing ? '' : 'animate-leg-back'}
                    style={{ transformBox: 'view-box', transformOrigin: '58px 98px' }}
                  >
                    {/* Upper leg / shorts cuff */}
                    <path
                      d="M58 98 L49 114 L38 118"
                      fill="none"
                      stroke="#553219"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M58 98 L51 110"
                      fill="none"
                      stroke="#244B70"
                      strokeWidth="14"
                      strokeLinecap="round"
                    />
                    {/* Back Sneaker */}
                    <g transform="translate(36, 118) rotate(24)">
                      <path
                        d="M-5 -2 C-5 -8, 10 -8, 14 -1 C15 2, 14 4, 11 4 L-5 4 Z"
                        fill="#1D4263"
                      />
                      <rect x="-5" y="2.5" width="19" height="3.2" rx="1.6" fill="#FAF9F5" />
                      <path d="M1 -4 L6 -2" stroke="#FAF9F5" strokeWidth="1.5" strokeLinecap="round" />
                    </g>
                  </g>

                  {/* Front Leg */}
                  <g
                    className={isFinishing ? '' : 'animate-leg-front'}
                    style={{ transformBox: 'view-box', transformOrigin: '60px 98px' }}
                  >
                    <path
                      d="M60 98 L72 112 L75 126"
                      fill="none"
                      stroke="#6E4427"
                      strokeWidth="10.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M60 98 L69 109"
                      fill="none"
                      stroke="#2F5D8A"
                      strokeWidth="14.5"
                      strokeLinecap="round"
                    />
                    {/* Front Sneaker */}
                    <g transform="translate(75, 126) rotate(-10)">
                      <path
                        d="M-6 -2 C-6 -8, 11 -8, 16 -1 C17 2, 16 4, 13 4 L-6 4 Z"
                        fill="#8B452F"
                      />
                      <rect x="-6" y="2.5" width="22" height="3.5" rx="1.75" fill="#FAF9F5" />
                      <path d="M2 -4 L7 -2" stroke="#FAF9F5" strokeWidth="1.6" strokeLinecap="round" />
                    </g>
                  </g>

                  {/* Torso: slight joyful forward lean */}
                  <g transform="rotate(8 60 86)">
                    {/* Shorts waist & body */}
                    <rect x="46" y="88" width="28" height="16" rx="6" fill="#2F5D8A" />
                    {/* Cream & navy striped toddler tee */}
                    <path
                      d="M45 64 C45 58, 75 58, 75 64 L77 90 C77 93, 43 93, 43 90 Z"
                      fill="#FAF9F5"
                    />
                    <path d="M44 71 H76 V75.5 H44 Z" fill="#1D4263" />
                    <path d="M43.5 81 H76.5 V85.5 H43.5 Z" fill="#1D4263" />
                    {/* Neck */}
                    <rect x="55" y="54" width="11" height="10" rx="4" fill="#6E4427" />
                    {/* Little blue collar trim */}
                    <path
                      d="M52 60 Q60.5 65 69 60"
                      fill="none"
                      stroke="#1D4263"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Head: joyful toddler proportions looking forward */}
                  <g transform="translate(65, 36) rotate(4)">
                    {/* Ear */}
                    <circle cx="-18" cy="3" r="5" fill="#5D371D" />
                    <circle cx="-18" cy="3" r="2.2" fill="#472814" />

                    {/* Rounded Toddler Head */}
                    <ellipse cx="0" cy="0" rx="22" ry="21.5" fill="#6E4427" />

                    {/* Subtle warm forehead highlight */}
                    <ellipse cx="6" cy="-7" rx="10" ry="6" fill="#845434" opacity="0.55" />

                    {/* Short soft curly hair cap */}
                    <g fill="#221712">
                      <path d="M-21 1 C-23 -15, -10 -24, 5 -23 C14 -22, 19 -16, 19 -10 C12 -14, 1 -13, -7 -10 C-13 -8, -17 -3, -21 1 Z" />
                      <circle cx="-16" cy="-12" r="6" />
                      <circle cx="-8" cy="-19" r="6.5" />
                      <circle cx="2" cy="-21" r="6.5" />
                      <circle cx="11" cy="-18" r="6" />
                      <circle cx="16" cy="-12" r="4.8" />
                      <circle cx="-19" cy="-4" r="4.8" />
                    </g>

                    {/* Eyebrow */}
                    <path
                      d="M7 -7 Q12 -10 16 -7"
                      fill="none"
                      stroke="#221712"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />

                    {/* Expressive bright eye facing forward */}
                    <ellipse cx="12" cy="-1.5" rx="3" ry="3.4" fill="#181210" />
                    <circle cx="13.1" cy="-2.6" r="1.15" fill="#FFFFFF" />

                    {/* Soft cute nose */}
                    <path
                      d="M17 3 Q20.5 5.2 17.5 7.5"
                      fill="none"
                      stroke="#4D2C16"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />

                    {/* Warm rosy toddler cheek */}
                    <ellipse cx="5" cy="6.5" rx="4.6" ry="2.8" fill="#B55F45" opacity="0.45" />

                    {/* Joyful open toddler smile */}
                    <path
                      d="M8 10.5 Q14.5 16.5 19.5 9.5 Z"
                      fill="#FFFFFF"
                      stroke="#432310"
                      strokeWidth="1.1"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10.5 13 Q14.5 15.2 17.8 11.8"
                      fill="none"
                      stroke="#D1786C"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Front Arm (swinging dynamically forward) */}
                  <g
                    className={isFinishing ? '' : 'animate-arm-front'}
                    style={{ transformBox: 'view-box', transformOrigin: '60px 66px' }}
                  >
                    <path
                      d="M60 67 L74 79 L84 71"
                      fill="none"
                      stroke="#6E4427"
                      strokeWidth="9.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="85" cy="70" r="4.8" fill="#6E4427" />
                    {/* Short sleeve */}
                    <path
                      d="M60 67 L69 74"
                      fill="none"
                      stroke="#FAF9F5"
                      strokeWidth="12.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M64 70 L67.5 72.8"
                      fill="none"
                      stroke="#1D4263"
                      strokeWidth="12.5"
                      strokeLinecap="butt"
                    />
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* Ground Horizon & Progress Rail */}
          <div className="relative w-full h-2.5 bg-[#B6DCF2] overflow-hidden">
            <div
              className="h-full bg-[#1D4263] will-change-transform origin-left"
              style={{
                transform: `scaleX(${clampedTrack / 100})`,
              }}
            />
          </div>

          {/* Milestone markers along the running path */}
          <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[#355E7D] tabular-nums">
            <span className={displayPercent >= 2 ? 'text-[#14324A] font-medium' : ''}>Birth</span>
            <span className={displayPercent >= 33 ? 'text-[#14324A] font-medium' : ''}>@1</span>
            <span className={displayPercent >= 66 ? 'text-[#14324A] font-medium' : ''}>@2</span>
            <span className={displayPercent >= 96 ? 'text-[#14324A] font-medium' : ''}>@3</span>
          </div>
        </div>
      </div>

      {/* Quiet Footer Row */}
      <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 md:px-10 pb-8 md:pb-10 flex items-center justify-between gap-4">
        <p className="text-sm text-[#2B5475]">
          {isFinishing
            ? 'Ready — opening monograph'
            : 'Welcome to Tatenda\u2019s World'}
        </p>

        <button
          type="button"
          onClick={handleSkip}
          className="px-4 py-2 min-h-[40px] text-xs font-medium text-[#14324A] border border-[#14324A]/25 hover:bg-white/55 hover:border-[#14324A]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14324A]"
        >
          Skip Intro
        </button>
      </div>
    </motion.div>
  );
}
