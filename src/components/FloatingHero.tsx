import { useEffect, useMemo, useRef } from 'react';
import { ArrowDown, ArrowUpRight, Heart } from 'lucide-react';
import { FEATURED_INDICES } from '../data';
import type { MonographPlate } from '../types';

interface FloatingHeroProps {
  plates: MonographPlate[];
  onSelectPlate: (plate: MonographPlate) => void;
  onExploreSphere: () => void;
  onReadChapters: () => void;
}

interface FloatingCardConfig {
  key: keyof typeof FEATURED_INDICES;
  label: string;
  caption: string;
  className: string;
  floatClass: string;
  pointerFactor: number;
  scrollFactor: number;
  tiltDeg: number;
}

const FLOATING_CARDS: FloatingCardConfig[] = [
  {
    key: 'birth',
    label: 'Birth',
    caption: 'PL. 00 · Arrival',
    className: 'top-[13%] sm:top-[13%] left-[3%] md:left-[6%] w-32 sm:w-44 lg:w-52',
    floatClass: 'animate-hero-float-a',
    pointerFactor: -26,
    scrollFactor: -0.18,
    tiltDeg: -3.5,
  },
  {
    key: 'age1',
    label: '@1',
    caption: 'PL. 01 · First Light',
    className: 'top-[14%] sm:top-[16%] right-[4%] md:right-[8%] w-24 sm:w-36 lg:w-42',
    floatClass: 'animate-hero-float-b',
    pointerFactor: 32,
    scrollFactor: -0.24,
    tiltDeg: 3,
  },
];

/**
 * Floating Parallax Hero inspired by ambient multi-layered parallax portfolios.
 * Features reactive magnetic cursor depth, scroll-linked mountain ridges, drifting clouds,
 * floating monograph portrait cards (Birth, @1), and a seamless bottom melt into
 * the #FAF9F5 archival paper canvas hosting the 3D Sphere.
 */
export default function FloatingHero({
  plates,
  onSelectPlate,
  onExploreSphere,
  onReadChapters,
}: FloatingHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);
  const cloudBackRef = useRef<HTMLDivElement>(null);
  const cloudFrontRef = useRef<HTMLDivElement>(null);
  const ridgeFarRef = useRef<SVGSVGElement>(null);
  const ridgeMidRef = useRef<SVGSVGElement>(null);
  const ridgeNearRef = useRef<SVGSVGElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const featuredPlates = useMemo(() => {
    return FLOATING_CARDS.map((cfg) => ({
      ...cfg,
      plate: plates.find((p) => p.index === FEATURED_INDICES[cfg.key]) ?? null,
    }));
  }, [plates]);

  // Compositor-only magnetic pointer & scroll-linked parallax (on-demand RAF, paused off-screen)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const sectionEl = sectionRef.current;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let scrollTarget = window.scrollY;
    let scrollCurrent = window.scrollY;
    let isVisible = true;
    let rafId = 0;
    let lastTime = 0;

    const applyTransforms = (now: number) => {
      rafId = 0;
      if (!isVisible) return;

      const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
      lastTime = now;

      const pointerBlend = 1 - Math.exp(-6.5 * dt);
      const scrollBlend = 1 - Math.exp(-14 * dt);

      current.x += (target.x - current.x) * pointerBlend;
      current.y += (target.y - current.y) * pointerBlend;
      scrollCurrent += (scrollTarget - scrollCurrent) * scrollBlend;

      const s = Math.max(0, Math.min(900, scrollCurrent));

      if (sunRef.current) {
        sunRef.current.style.transform = `translate3d(${current.x * -14}px, ${current.y * -10 + s * 0.22}px, 0)`;
      }
      if (cloudBackRef.current) {
        cloudBackRef.current.style.transform = `translate3d(${current.x * -22}px, ${current.y * -12 + s * 0.14}px, 0)`;
      }
      if (cloudFrontRef.current) {
        cloudFrontRef.current.style.transform = `translate3d(${current.x * 28}px, ${current.y * 16 + s * 0.08}px, 0)`;
      }
      if (ridgeFarRef.current) {
        ridgeFarRef.current.style.transform = `translate3d(${current.x * -10}px, ${s * 0.22}px, 0)`;
      }
      if (ridgeMidRef.current) {
        ridgeMidRef.current.style.transform = `translate3d(${current.x * -18}px, ${s * 0.13}px, 0)`;
      }
      if (ridgeNearRef.current) {
        ridgeNearRef.current.style.transform = `translate3d(${current.x * -28}px, ${s * 0.05}px, 0)`;
      }
      if (copyRef.current) {
        copyRef.current.style.transform = `translate3d(${current.x * 10}px, ${current.y * 8 + s * 0.16}px, 0)`;
      }

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const cfg = FLOATING_CARDS[idx];
        const px = current.x * cfg.pointerFactor;
        const py = current.y * (cfg.pointerFactor * 0.65) + s * cfg.scrollFactor;
        el.style.transform = `translate3d(${px}px, ${py}px, 0) rotate(${cfg.tiltDeg}deg)`;
      });

      const pointerDelta = Math.abs(target.x - current.x) + Math.abs(target.y - current.y);
      const scrollDelta = Math.abs(scrollTarget - scrollCurrent);
      if (pointerDelta > 0.001 || scrollDelta > 0.25) {
        rafId = window.requestAnimationFrame(applyTransforms);
      } else {
        lastTime = 0;
      }
    };

    const scheduleFrame = () => {
      if (!isVisible || rafId) return;
      rafId = window.requestAnimationFrame(applyTransforms);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !isVisible) return;
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
      scheduleFrame();
    };

    const handlePointerLeave = () => {
      target.x = 0;
      target.y = 0;
      scheduleFrame();
    };

    const handleScroll = () => {
      scrollTarget = window.scrollY;
      scheduleFrame();
    };

    const observer =
      sectionEl && 'IntersectionObserver' in window
        ? new IntersectionObserver(
            ([entry]) => {
              isVisible = entry.isIntersecting;
              if (isVisible) {
                scrollTarget = window.scrollY;
                scheduleFrame();
              } else if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
                lastTime = 0;
              }
            },
            { rootMargin: '120px 0px' }
          )
        : null;

    if (observer && sectionEl) observer.observe(sectionEl);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('scroll', handleScroll, { passive: true });
    scheduleFrame();

    return () => {
      observer?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative w-full h-[calc(100svh-4rem)] min-h-[600px] max-h-[980px] overflow-hidden bg-gradient-to-b from-[#CCE2F2] via-[#E6F1F8] to-[#FAF9F5] flex items-center justify-center"
    >
      {/* Mobile-only eyebrow positioned cleanly above floating images and clouds */}
      <p className="sm:hidden pointer-events-none absolute top-4 inset-x-0 z-30 text-center font-mono text-[10px] tracking-[0.2em] uppercase text-[#2D4A66] px-4">
        Vol 1 · Documentary Monograph
      </p>

      {/* Ambient Sun & Horizon Glow */}
      <div
        ref={sunRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 w-[56vw] max-w-[680px] aspect-square rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(255,250,240,0.92) 0%, rgba(246,238,225,0.45) 45%, rgba(230,241,248,0) 75%)',
        }}
      />

      {/* Far drifting cloud layer */}
      <div
        ref={cloudBackRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <svg
          viewBox="0 0 260 80"
          className="absolute top-[11%] left-[18%] w-44 sm:w-64 text-white/75 animate-hero-cloud-slow"
          fill="currentColor"
        >
          <path d="M36 72h188c22 0 36-13 36-28 0-16-14-27-30-27-4 0-7 0-10 1C212 6 196 0 179 0c-22 0-40 13-46 31-5-2-11-4-17-4-20 0-37 13-41 30-4-1-8-2-12-2-16 0-27 8-27 17z" />
        </svg>
        <svg
          viewBox="0 0 220 72"
          className="absolute top-[28%] right-[16%] w-40 sm:w-56 text-white/65 animate-hero-cloud-medium"
          fill="currentColor"
        >
          <path d="M32 64h156c18 0 32-11 32-24 0-14-12-24-27-24-3 0-6 0-9 1C177 5 163 0 148 0c-19 0-35 12-40 27-4-2-9-3-14-3-17 0-31 11-35 25-3-1-6-1-9-1-14 0-24 7-24 16z" />
        </svg>
      </div>

      {/* Near drifting cloud wisps */}
      <div
        ref={cloudFrontRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <svg
          viewBox="0 0 200 62"
          className="absolute top-[46%] left-[-2%] w-44 sm:w-72 text-white/55 animate-hero-cloud-fast"
          fill="currentColor"
        >
          <path d="M28 56h144c16 0 28-10 28-21 0-12-11-21-24-21-3 0-5 0-8 1C161 5 148 0 134 0c-17 0-31 10-35 23-4-2-9-3-14-3-15 0-28 10-31 22-3-1-6-1-9-1-11 0-20 7-20 15z" />
        </svg>
        <svg
          viewBox="0 0 240 72"
          className="absolute top-[39%] right-[-4%] w-52 sm:w-80 text-white/50 animate-hero-cloud-slow"
          style={{ animationDelay: '-6s' }}
          fill="currentColor"
        >
          <path d="M34 64h172c20 0 34-11 34-24 0-14-13-24-29-24-4 0-7 0-10 1C193 6 177 0 161 0c-20 0-37 12-43 28-5-2-10-3-16-3-18 0-33 11-37 25-4-1-7-2-11-2-14 0-24 7-24 16z" />
        </svg>
      </div>

      {/* Layered Atmospheric Mountain Ridges (melting into #FAF9F5 below) */}
      <svg
        ref={ridgeFarRef}
        viewBox="0 0 1440 340"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-[108%] -left-[4%] h-[40%] will-change-transform"
      >
        <path
          d="M0 170 C190 95, 360 215, 580 128 C780 50, 990 198, 1210 110 C1320 68, 1390 112, 1440 100 L1440 340 L0 340 Z"
          fill="#C2D5E4"
          opacity="0.72"
        />
      </svg>

      <svg
        ref={ridgeMidRef}
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-[110%] -left-[5%] h-[32%] will-change-transform"
      >
        <path
          d="M0 156 C210 210, 420 86, 660 144 C880 196, 1080 92, 1280 132 C1360 148, 1410 130, 1440 122 L1440 320 L0 320 Z"
          fill="#98B2C7"
          opacity="0.58"
        />
      </svg>

      <svg
        ref={ridgeNearRef}
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-[112%] -left-[6%] h-[24%] will-change-transform"
      >
        <path
          d="M0 148 C260 88, 490 198, 760 132 C1020 68, 1220 176, 1440 118 L1440 280 L0 280 Z"
          fill="#6C89A3"
          opacity="0.28"
        />
        <path
          d="M0 202 C280 158, 560 232, 860 184 C1120 144, 1290 212, 1440 186 L1440 280 L0 280 Z"
          fill="#FAF9F5"
        />
      </svg>

      {/* Floating Parallax Portrait Cards (Birth, @1, @2, @3) */}
      <div className="pointer-events-none absolute inset-0 max-w-[1440px] mx-auto z-10">
        {featuredPlates.map((item, idx) => {
          if (!item.plate || !item.plate.image) return null;
          const plate = item.plate;
          const imgSrc = plate.thumbnail || plate.image;

          return (
            <div
              key={item.key}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`absolute ${item.className} will-change-transform pointer-events-auto`}
              style={{ transform: `rotate(${item.tiltDeg}deg)` }}
            >
              <button
                type="button"
                onClick={() => onSelectPlate(plate)}
                aria-label={`Open ${item.label} plate: ${plate.title}`}
                className={`group w-full text-left bg-[#FAF9F5] p-1.5 sm:p-2 border border-[#DDD6C9] shadow-[0_18px_40px_rgba(22,34,48,0.12)] hover:shadow-[0_24px_48px_rgba(22,34,48,0.2)] transition-shadow duration-300 cursor-pointer ${item.floatClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B452F]`}
              >
                <div
                  className={`${
                    item.key === 'birth' ? 'aspect-[4/3]' : 'aspect-[3/4]'
                  } w-full overflow-hidden bg-[#F2EEE6]`}
                >
                  <img
                    src={imgSrc}
                    alt={`${item.label} portrait — Tatenda Ngwerume`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${
                      item.key === 'birth' ? 'object-center' : 'object-[center_30%]'
                    } group-hover:scale-105 transition-transform duration-500 ease-out`}
                  />
                </div>
                <div className="pt-1.5 pb-0.5 px-0.5 flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] tracking-wider text-[#1C1917] font-medium truncate">
                    {item.label}
                  </span>
                  <ArrowUpRight className="w-3 h-3 text-[#635C52] group-hover:text-[#8B452F] transition-colors shrink-0" />
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Centered Editorial Hero Lockup */}
      <div
        ref={copyRef}
        className="relative z-20 max-w-2xl mx-auto px-6 pt-16 sm:pt-0 text-center will-change-transform"
      >
        <p className="hidden sm:block font-mono text-[11px] tracking-[0.22em] uppercase text-[#2D4A66] mb-3">
          Vol 1 · Documentary Monograph
        </p>

        <h1 className="font-display text-[clamp(2.55rem,6.5vw,5.25rem)] font-medium leading-[1.0] tracking-[-0.025em] text-[#162230] text-balance">
          Welcome to Tatenda&apos;s World
        </h1>

        <p className="mt-5 text-[15px] sm:text-base text-[#364F68] max-w-xl mx-auto leading-relaxed">
          Small shoes, giant leaps: A living archive of curiosity, chaos, and growing up.{' '}
          <Heart
            className="inline-block w-4 h-4 text-[#8B452F] fill-[#8B452F] align-[-2px] ml-0.5"
            aria-label="heart"
          />
        </p>

        <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onExploreSphere}
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] bg-[#162230] text-[#FAF9F5] text-xs font-medium tracking-wide hover:bg-[#8B452F] transition-all duration-300 ease-out active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B452F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E6F1F8]"
          >
            <span>Explore Sphere</span>
            <ArrowDown className="w-3.5 h-3.5 animate-chapters-arrow" />
          </button>

          <button
            type="button"
            onClick={onReadChapters}
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] bg-[#FAF9F5]/85 border border-[#162230]/20 text-[#162230] text-xs font-medium tracking-wide hover:bg-[#FAF9F5] hover:border-[#162230]/50 transition-all duration-300 ease-out active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162230]"
          >
            <span>Read Chapters</span>
          </button>
        </div>
      </div>
    </section>
  );
}
