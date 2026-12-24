import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { buildDefaultPlates, mergePlatesWithOverrides } from './data';
import {
  loadPlateOverrides,
  savePlateOverride,
  deletePlateOverride,
  clearAllPlateOverrides,
} from './utils/storage';
import type { MonographPlate } from './types';
import FloatingHero from './components/FloatingHero';
import GalleryGlobe from './components/GalleryGlobe';
import ChaptersSection from './components/ChaptersSection';
import TimelineSection from './components/TimelineSection';
import ToddlerLoadingScreen from './components/ToddlerLoadingScreen';

const PlateModal = lazy(() => import('./components/PlateModal'));

type ActiveSection = 'hero' | 'archive' | 'chapters' | 'timeline';

export default function App() {
  const defaultPlates = useMemo(() => buildDefaultPlates(), []);
  const [plates, setPlates] = useState<MonographPlate[]>(defaultPlates);
  const [selectedPlate, setSelectedPlate] = useState<{
    plate: MonographPlate;
    mode?: 'view' | 'edit';
  } | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ index: number; nonce: number } | null>(null);
  const [homeResetNonce, setHomeResetNonce] = useState(0);
  const [brandBounceCount, setBrandBounceCount] = useState(0);
  const [isBouncing, setIsBouncing] = useState(false);
  const [activeSection, setActiveSection] = useState<ActiveSection>('hero');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Track scroll position for sticky header elevation & deterministic active nav link
  // Uses cached section offsets + requestAnimationFrame throttle to prevent layout thrash
  useEffect(() => {
    let rafId = 0;
    let lastScrolled = false;
    let lastSection: ActiveSection = 'hero';
    let tops = { archive: 0, chapters: 0, timeline: 0 };

    const measureOffsets = () => {
      tops = {
        archive: document.getElementById('archive')?.offsetTop ?? Number.MAX_SAFE_INTEGER,
        chapters: document.getElementById('chapters')?.offsetTop ?? Number.MAX_SAFE_INTEGER,
        timeline: document.getElementById('timeline')?.offsetTop ?? Number.MAX_SAFE_INTEGER,
      };
    };

    const updateScrollState = () => {
      rafId = 0;
      const y = window.scrollY;
      const nextScrolled = y > 16;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setIsScrolled(nextScrolled);
      }

      const probeY = y + 200;
      let nextSection: ActiveSection = 'hero';
      if (probeY >= tops.timeline) {
        nextSection = 'timeline';
      } else if (probeY >= tops.chapters) {
        nextSection = 'chapters';
      } else if (probeY >= tops.archive) {
        nextSection = 'archive';
      }

      if (nextSection !== lastSection) {
        lastSection = nextSection;
        setActiveSection(nextSection);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScrollState);
    };

    const onResize = () => {
      measureOffsets();
      onScroll();
    };

    const mainEl = document.querySelector('main');
    const resizeObserver =
      mainEl && 'ResizeObserver' in window
        ? new ResizeObserver(() => {
            measureOffsets();
            onScroll();
          })
        : null;
    if (resizeObserver && mainEl) resizeObserver.observe(mainEl);

    measureOffsets();
    updateScrollState();
    const remeasureTimer = window.setTimeout(measureOffsets, 450);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      resizeObserver?.disconnect();
      window.clearTimeout(remeasureTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Silently warm lazy modal chunks after initial load so opening any plate or video reel is instant
  useEffect(() => {
    if (isInitialLoading) return;
    const warm = () => {
      void import('./components/PlateModal');
      void import('./components/FamilyVideoModal');
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warm, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warm, 500);
    return () => window.clearTimeout(timer);
  }, [isInitialLoading]);

  // Lock background page scroll while loading screen or modal viewer/editor is open
  useEffect(() => {
    if (!selectedPlate && !isInitialLoading) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedPlate, isInitialLoading]);

  // Hydrate persisted family photographs & notes from local IndexedDB
  useEffect(() => {
    let active = true;
    loadPlateOverrides().then((overrides) => {
      if (!active || overrides.size === 0) return;
      setPlates(mergePlatesWithOverrides(defaultPlates, overrides));
    });
    return () => {
      active = false;
    };
  }, [defaultPlates]);

  const scrollToSection = useCallback((sectionId: ActiveSection) => {
    setActiveSection(sectionId);
    if (sectionId === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleHomeClick = useCallback(() => {
    setSelectedPlate(null);
    setActiveSection('hero');
    // Restart smooth CSS bounce animation cleanly even on rapid consecutive clicks
    setIsBouncing(false);
    setBrandBounceCount((prev) => prev + 1);
    window.requestAnimationFrame(() => {
      setIsBouncing(true);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setHomeResetNonce((prev) => prev + 1);
  }, []);

  const handleFocusOnSphere = useCallback(
    (plateIndex: number) => {
      setSelectedPlate(null);
      scrollToSection('archive');
      setFocusRequest({ index: plateIndex, nonce: Date.now() });
    },
    [scrollToSection]
  );

  const handleOpenAddMemory = useCallback(() => {
    // Open the next unrecorded annual milestone (@4, @5, ...) or first open slot
    const nextAnnualBlank = plates.find((p) => p.isAnnualMilestone && !p.image);
    const nextAnyBlank = plates.find((p) => !p.image);
    const target = nextAnnualBlank || nextAnyBlank || plates[0];
    if (target) {
      setSelectedPlate({ plate: target, mode: 'edit' });
    }
  }, [plates]);

  const handleSavePlate = useCallback(
    async (
      plateIndex: number,
      updates: {
        label: string;
        title: string;
        date: string;
        location: string;
        note: string;
        detail: string;
        image: string | null;
      }
    ) => {
      await savePlateOverride({
        index: plateIndex,
        ...updates,
        updatedAt: Date.now(),
      });
      setPlates((prev) =>
        prev.map((p) =>
          p.index === plateIndex
            ? {
                ...p,
                ...updates,
                thumbnail: updates.image || undefined,
                isCustom: true,
              }
            : p
        )
      );
    },
    []
  );

  const handleRevertPlate = useCallback(
    async (plateIndex: number) => {
      await deletePlateOverride(plateIndex);
      const original = defaultPlates[plateIndex];
      if (!original) return;
      setPlates((prev) => prev.map((p) => (p.index === plateIndex ? original : p)));
    },
    [defaultPlates]
  );

  const handleResetArchive = useCallback(async () => {
    await clearAllPlateOverrides();
    setPlates(defaultPlates);
  }, [defaultPlates]);

  const navItems: Array<{ id: ActiveSection; label: string }> = [
    { id: 'archive', label: 'Sphere' },
    { id: 'chapters', label: 'Chapters' },
    { id: 'timeline', label: 'Timeline' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#FAF9F5] text-[#1C1917] flex flex-col">
      {/* Ambient kinetic TaTa preloader */}
      {isInitialLoading && (
        <ToddlerLoadingScreen
          key="toddler-loading-screen"
          onComplete={() => setIsInitialLoading(false)}
        />
      )}

      {/* Strict 3-Zone Sticky Header Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-40 w-full transition-[height,background-color,border-color,box-shadow] duration-300 ease-out border-b px-5 md:px-10 ${
          isScrolled
            ? 'h-14 bg-[#FAF9F5] border-[#DDD6C9] shadow-[0_6px_24px_rgba(28,25,23,0.08)]'
            : 'h-16 bg-[#FAF9F5]/95 border-[#DDD6C9]/80'
        }`}
      >
        <div className="h-full max-w-[1440px] mx-auto flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Interactive Home Button with smooth spring bounce */}
          <button
            type="button"
            onClick={handleHomeClick}
            aria-label="Tatenda Ngwerume — Return home and reset globe"
            className="font-display text-xl md:text-2xl font-medium tracking-tight text-[#1C1917] hover:text-[#8B452F] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B452F] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF9F5]"
          >
            <span
              key={brandBounceCount}
              onAnimationEnd={() => setIsBouncing(false)}
              className={`inline-block ${isBouncing ? 'animate-brand-bounce' : ''}`}
            >
              Tatenda Ngwerume
            </span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 sm:gap-7 text-xs sm:text-sm font-medium text-[#635C52]"
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#1C1917] border-[#8B452F]'
                      : 'border-transparent hover:text-[#1C1917] hover:border-[#DDD6C9]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenAddMemory}
              className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-[#FAF9F5] hover:bg-[#8B452F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Memory
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full pt-16">
        {/* Section 1: Ambient Floating Parallax Hero */}
        <FloatingHero
          plates={plates}
          onSelectPlate={(plate) => setSelectedPlate({ plate })}
          onExploreSphere={() => scrollToSection('archive')}
          onReadChapters={() => scrollToSection('chapters')}
        />

        {/* Section 2: Full-Viewport 3D Spherical Documentary Archive */}
        <section
          id="archive"
          className="relative scroll-mt-14 w-full h-[calc(100svh-3.5rem)] min-h-[580px] max-h-[960px] overflow-hidden bg-[#FAF9F5]"
        >
          <motion.div
            animate={{
              scale: selectedPlate ? 0.96 : 1,
              opacity: selectedPlate ? 0.35 : 1,
            }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className={`w-full h-full ${selectedPlate ? 'pointer-events-none' : ''}`}
          >
            <GalleryGlobe
              plates={plates}
              focusRequest={focusRequest}
              homeResetNonce={homeResetNonce}
              onSelect={(plate) => setSelectedPlate({ plate })}
              onJumpToChapters={() => scrollToSection('chapters')}
            />
          </motion.div>
        </section>

        {/* Section 3: Chapters — Motion Picture Family Video Messages */}
        <ChaptersSection />

        {/* Section 3: Timeline */}
        <TimelineSection
          plates={plates}
          onSelectPlate={(plate) => setSelectedPlate({ plate })}
          onFocusOnSphere={handleFocusOnSphere}
          onResetArchive={handleResetArchive}
        />
      </main>

      {/* Quiet Archival Colophon Footer */}
      <footer className="w-full bg-[#FAF9F5] border-t border-[#DDD6C9] py-10 px-6 md:px-10">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-display text-xl text-[#1C1917]">Tatenda Ngwerume</p>
            <p className="text-xs text-[#787066] mt-0.5">
              Documentary monograph · Birth through Age Three, and the open pages beyond
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#635C52]">
            <button
              type="button"
              onClick={() => scrollToSection('archive')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              Sphere
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('chapters')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              Chapters
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('timeline')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={handleOpenAddMemory}
              className="text-[#8B452F] hover:text-[#6F3523] font-medium transition-colors cursor-pointer"
            >
              Add Memory
            </button>
          </div>
        </div>
      </footer>

      {/* Plate Detail Viewer & Future Photo Upload Modal */}
      <AnimatePresence>
        {selectedPlate && (
          <Suspense fallback={null}>
            <PlateModal
              key={`plate-${selectedPlate.plate.index}`}
              plate={selectedPlate.plate}
              initialMode={selectedPlate.mode}
              onClose={() => setSelectedPlate(null)}
              onSave={handleSavePlate}
              onRevertDefault={handleRevertPlate}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  );
}
