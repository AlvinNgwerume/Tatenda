import { Suspense, useRef, useEffect, useState, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ArrowDown,
  Compass,
} from 'lucide-react';
import { FEATURED_INDICES, GLOBE_RADIUS, getRotationForSlot } from '../data';
import type { MonographPlate } from '../types';
import Globe, { IDLE_SPIN_VELOCITY, type FocusTarget } from './Globe';

const isMobileViewport = () => typeof window !== 'undefined' && window.innerWidth < 768;
const getDefaultCameraZ = () => (isMobileViewport() ? 27.2 : 19.6);
const getMaxCameraZ = () => (isMobileViewport() ? 35 : 28);
const MIN_CAMERA_Z = -GLOBE_RADIUS * 0.8; // Deep penetration inside the sphere

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function CameraController({
  targetZ,
  onDistanceChange,
}: {
  targetZ: React.MutableRefObject<number>;
  onDistanceChange: (z: number) => void;
}) {
  const lastReportedTimeRef = useRef(0);
  const lastReportedValRef = useRef(getDefaultCameraZ());

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    // Smooth frame-rate-independent camera Z penetration
    state.camera.position.z = THREE.MathUtils.damp(
      state.camera.position.z,
      targetZ.current,
      4.2,
      dt
    );

    const now = performance.now();
    if (
      now - lastReportedTimeRef.current > 100 &&
      Math.abs(state.camera.position.z - lastReportedValRef.current) > 0.05
    ) {
      lastReportedTimeRef.current = now;
      lastReportedValRef.current = state.camera.position.z;
      onDistanceChange(state.camera.position.z);
    }
  });
  return null;
}

interface GalleryGlobeProps {
  plates: MonographPlate[];
  focusRequest?: { index: number; nonce: number } | null;
  homeResetNonce?: number;
  onSelect: (plate: MonographPlate) => void;
  onJumpToChapters: () => void;
}

const FEATURED_BUTTONS: Array<{ key: keyof typeof FEATURED_INDICES; label: string }> = [
  { key: 'birth', label: 'Birth' },
  { key: 'age1', label: '@1' },
  { key: 'age2', label: '@2' },
  { key: 'age3', label: '@3' },
];

export default function GalleryGlobe({
  plates,
  focusRequest,
  homeResetNonce = 0,
  onSelect,
  onJumpToChapters,
}: GalleryGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initialFocus = useRef(getRotationForSlot(FEATURED_INDICES.birth));
  const [isSoftwareGl] = useState(() => detectSoftwareGl());

  // Interaction State Refs
  const targetZ = useRef(getDefaultCameraZ());
  const rotationState = useRef({ x: initialFocus.current.x, y: initialFocus.current.y });
  const velocityState = useRef({ x: 0, y: IDLE_SPIN_VELOCITY });
  const idleDirectionRef = useRef(1);
  const focusTargetRef = useRef<FocusTarget | null>(null);
  const isDragging = useRef(false);
  const didDrag = useRef(false);
  const dragDistance = useRef(0);
  const lastMouse = useRef({ x: 0, y: 0 });
  const lastMoveTimeRef = useRef(0);
  const flickVelocityRef = useRef({ x: 0, y: 0 });
  const lastPinchDist = useRef<number | null>(null);
  const lastInteractionTime = useRef(Date.now() - 2500);
  const pointerPos = useRef({ x: 0, y: 0 });

  // HUD / UI state
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hoveredPlate, setHoveredPlate] = useState<MonographPlate | null>(null);
  const [cameraZ, setCameraZ] = useState(getDefaultCameraZ());
  const [dockExpanded, setDockExpanded] = useState(true);
  const [activeJump, setActiveJump] = useState<string | null>('birth');
  const [isInView, setIsInView] = useState(true);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Pause 3D WebGL frame loop whenever the sphere section scrolls completely off-screen
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const isInsideSphere = cameraZ < GLOBE_RADIUS * 0.45;
  const clampTargetZ = (z: number) => Math.max(MIN_CAMERA_Z, Math.min(getMaxCameraZ(), z));

  const adjustZoom = useCallback((deltaZ: number) => {
    lastInteractionTime.current = Date.now();
    targetZ.current = clampTargetZ(targetZ.current + deltaZ);
  }, []);

  const toggleInsideView = useCallback(() => {
    lastInteractionTime.current = Date.now();
    if (targetZ.current < GLOBE_RADIUS * 0.45) {
      targetZ.current = getDefaultCameraZ();
    } else {
      targetZ.current = -GLOBE_RADIUS * 0.62;
    }
  }, []);

  const resetToOpeningState = useCallback(() => {
    targetZ.current = getDefaultCameraZ();
    const homeRot = getRotationForSlot(FEATURED_INDICES.birth);
    focusTargetRef.current = { x: homeRot.x, y: homeRot.y, restoreIdle: true };
    idleDirectionRef.current = 1;
    setActiveJump('birth');
    setDockExpanded(true);
    setHoveredPlate(null);
    lastInteractionTime.current = Date.now();
  }, []);

  const jumpToSlot = useCallback((key: keyof typeof FEATURED_INDICES) => {
    lastInteractionTime.current = Date.now();
    const slotIdx = FEATURED_INDICES[key];
    const targetRot = getRotationForSlot(slotIdx);
    focusTargetRef.current = { x: targetRot.x, y: targetRot.y, restoreIdle: true };
    setActiveJump(key);
  }, []);

  // Smoothly reset globe to opening state when clicking the sticky header home button
  useEffect(() => {
    if (homeResetNonce <= 0) return;
    resetToOpeningState();
  }, [homeResetNonce, resetToOpeningState]);

  // Respond to external "Locate on Sphere" requests from Chapters or Timeline
  useEffect(() => {
    if (!focusRequest) return;
    lastInteractionTime.current = Date.now();
    const targetRot = getRotationForSlot(focusRequest.index);
    focusTargetRef.current = { x: targetRot.x, y: targetRot.y, restoreIdle: true };
    const matchedFeatured = (
      Object.entries(FEATURED_INDICES) as Array<[keyof typeof FEATURED_INDICES, number]>
    ).find(([, idx]) => idx === focusRequest.index);
    setActiveJump(matchedFeatured ? matchedFeatured[0] : null);
    if (targetZ.current > getDefaultCameraZ() + 2 || targetZ.current < 4) {
      targetZ.current = getDefaultCameraZ();
    }
    setHoveredPlate(null);
  }, [focusRequest]);

  // Keyboard shortcut 'H' to toggle dock (Zen / full unobstructed globe view)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'h') {
        setDockExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Non-passive wheel & pinch handlers for exact zoom penetration feel
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      const wantsZoom = e.ctrlKey || e.metaKey || e.shiftKey;
      const defaultZ = getDefaultCameraZ();
      const zoomedIn = targetZ.current < defaultZ - 0.35;

      // Always intercept trackpad pinch / modifier+wheel for smooth zoom.
      // When already zoomed inside the sphere, allow wheel zoom until returning to default distance,
      // so normal vertical scrolling never traps visitors from reaching Chapters or Timeline.
      if (wantsZoom) {
        e.preventDefault();
        lastInteractionTime.current = Date.now();
        targetZ.current = clampTargetZ(targetZ.current + e.deltaY * (e.ctrlKey ? 0.045 : 0.018));
        return;
      }

      if (zoomedIn) {
        const nextZ = targetZ.current + e.deltaY * 0.015;
        if (nextZ < defaultZ) {
          e.preventDefault();
          lastInteractionTime.current = Date.now();
          targetZ.current = clampTargetZ(nextZ);
        } else {
          targetZ.current = defaultZ;
        }
      }
    };

    const getTouchDistance = (touches: TouchList) => {
      if (touches.length < 2) return 0;
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        lastPinchDist.current = getTouchDistance(e.touches);
        focusTargetRef.current = null;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && lastPinchDist.current !== null) {
        e.preventDefault();
        const dist = getTouchDistance(e.touches);
        const delta = lastPinchDist.current - dist;
        lastPinchDist.current = dist;
        lastInteractionTime.current = Date.now();
        targetZ.current = clampTargetZ(targetZ.current + delta * 0.06);
      }
    };

    const handleTouchEnd = () => {
      lastPinchDist.current = null;
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button')) return;
    isDragging.current = true;
    didDrag.current = false;
    dragDistance.current = 0;
    focusTargetRef.current = null;
    flickVelocityRef.current = { x: 0, y: 0 };
    lastMoveTimeRef.current = performance.now();
    setActiveJump(null);
    setHoveredPlate(null);
    setIsMouseDown(true);
    lastMouse.current = { x: e.clientX, y: e.clientY };
    lastInteractionTime.current = Date.now();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    pointerPos.current = { x: e.clientX, y: e.clientY };
    if (tooltipRef.current) {
      tooltipRef.current.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
    }

    if (!isDragging.current) return;

    const now = performance.now();
    const dtMs = Math.max(8, Math.min(64, now - lastMoveTimeRef.current));
    lastMoveTimeRef.current = now;

    const deltaX = e.clientX - lastMouse.current.x;
    const deltaY = e.clientY - lastMouse.current.y;
    lastMouse.current = { x: e.clientX, y: e.clientY };

    dragDistance.current += Math.abs(deltaX) + Math.abs(deltaY);
    if (dragDistance.current > 6) {
      didDrag.current = true;
    }

    // Scale sphere rotation speed directly from pointer speed (normalized to 16.67ms frame):
    // slow gentle drag moves slowly; fast flick builds swift, crisp momentum.
    const stepY = (deltaX * 0.0046) * (16.67 / dtMs);
    const stepX = (deltaY * 0.0042) * (16.67 / dtMs);

    // Smoothly track recent flick velocity for natural release inertia
    flickVelocityRef.current.y = flickVelocityRef.current.y * 0.45 + stepY * 0.55;
    flickVelocityRef.current.x = flickVelocityRef.current.x * 0.45 + stepX * 0.55;

    velocityState.current.y = deltaX * 0.0048;
    velocityState.current.x = deltaY * 0.0044;
    lastInteractionTime.current = Date.now();
  };

  const handlePointerUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    setIsMouseDown(false);
    lastInteractionTime.current = Date.now();

    // Transfer pointer speed smoothly on release:
    // if viewer stopped moving before letting go (>100ms pause), glide softly down to idle slow motion
    const timeSinceMove = performance.now() - lastMoveTimeRef.current;
    if (didDrag.current && timeSinceMove < 110) {
      velocityState.current.y = Math.max(-0.11, Math.min(0.11, flickVelocityRef.current.y * 0.92));
      velocityState.current.x = Math.max(-0.08, Math.min(0.08, flickVelocityRef.current.x * 0.8));
      if (Math.abs(velocityState.current.y) > 0.001) {
        idleDirectionRef.current = velocityState.current.y > 0 ? 1 : -1;
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`w-full h-full relative select-none bg-[#FAF9F5] overflow-hidden ${
        isMouseDown ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Subtle top-left editorial label anchored quietly over the 3D gallery */}
      <div className="pointer-events-none absolute top-6 left-6 md:left-10 z-20 max-w-xs sm:max-w-md">
        <h2 className="font-display text-3xl md:text-[38px] font-medium text-[#1C1917] leading-[1.06] tracking-tight text-balance">
          Explore Tata&apos;s World!
        </h2>
        <p className="text-[13px] text-[#635C52] mt-2 leading-relaxed">
          From fearless adventures and family snuggles to dramatic floor collapses, or as we
          call it: I&apos;m not crying, I&apos;m just passionately expressing my snack needs!
        </p>
      </div>

      {/* 3D Spherical WebGL Canvas */}
      <Canvas
        frameloop={isInView ? 'always' : 'demand'}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        }}
        camera={{ position: [0, 0, getDefaultCameraZ()], fov: 45, near: 0.1 }}
        onCreated={({ gl, scene }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          scene.background = new THREE.Color('#FAF9F5');
          gl.domElement.addEventListener(
            'webglcontextlost',
            (event) => {
              event.preventDefault();
            },
            false
          );
        }}
      >
        <CameraController targetZ={targetZ} onDistanceChange={setCameraZ} />
        <Suspense fallback={null}>
          <Globe
            plates={plates}
            rotationState={rotationState}
            velocityState={velocityState}
            idleDirectionRef={idleDirectionRef}
            focusTargetRef={focusTargetRef}
            isDragging={isDragging}
            didDrag={didDrag}
            lastInteraction={lastInteractionTime}
            onSelect={onSelect}
            onHover={(plate) => setHoveredPlate(plate)}
            onHoverOut={() => setHoveredPlate(null)}
          />
        </Suspense>
      </Canvas>

      {/* Cursor-tracking hover tooltip */}
      {hoveredPlate && !isMouseDown && (
        <div
          ref={tooltipRef}
          className="pointer-events-none fixed top-0 left-0 z-50 bg-[#1C1917] text-[#FAF9F5] px-3.5 py-2 text-xs whitespace-nowrap shadow-lg"
          style={{
            willChange: 'transform',
            transform: `translate(${pointerPos.current.x + 18}px, ${pointerPos.current.y + 18}px)`,
          }}
        >
          <span className="font-mono text-[11px] text-[#DDD6C9] mr-2">
            {hoveredPlate.accession}
          </span>
          <span className="font-medium">
            {hoveredPlate.image
              ? `${hoveredPlate.label} — ${hoveredPlate.title}`
              : `${hoveredPlate.label} — Click to add photo`}
          </span>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (zero side-panel clutter, solid surface) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setDockExpanded((prev) => !prev)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF9F5] border border-[#DDD6C9] text-[11px] font-mono text-[#635C52] hover:text-[#1C1917] hover:border-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-expanded={dockExpanded}
        >
          {dockExpanded ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {dockExpanded && (
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 sm:gap-2 px-3 py-2 bg-[#FAF9F5]/95 border border-[#DDD6C9] shadow-[0_8px_30px_rgba(28,25,23,0.08)]">
            {/* Highlighted Milestone Jump Controls */}
            <div className="flex items-center gap-1">
              {FEATURED_BUTTONS.map(({ key, label }) => {
                const isActive = activeJump === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => jumpToSlot(key)}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#1C1917] text-[#FAF9F5]'
                        : 'text-[#1C1917] hover:bg-[#F2EEE6]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:block w-px h-5 bg-[#DDD6C9] mx-1" aria-hidden="true" />

            {/* Zoom & Interior Sphere Penetration Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => adjustZoom(4.5)}
                title="Zoom out"
                aria-label="Zoom out"
                className="p-1.5 text-[#1C1917] hover:bg-[#F2EEE6] transition-colors cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleInsideView}
                title="Toggle inside / outside sphere view"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#635C52] hover:text-[#1C1917] hover:bg-[#F2EEE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{isInsideSphere ? 'Inside' : 'Outside'}</span>
                <span className="hidden md:inline text-[#787066]">
                  {cameraZ.toFixed(1)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => adjustZoom(-4.5)}
                title="Zoom in"
                aria-label="Zoom in"
                className="p-1.5 text-[#1C1917] hover:bg-[#F2EEE6] transition-colors cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={resetToOpeningState}
                title="Reset view"
                aria-label="Reset view"
                className="p-1.5 text-[#635C52] hover:text-[#1C1917] hover:bg-[#F2EEE6] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="hidden sm:block w-px h-5 bg-[#DDD6C9] mx-1" aria-hidden="true" />

            {/* Smooth scroll jump straight to Chapters with continuous bouncing arrow */}
            <button
              type="button"
              onClick={onJumpToChapters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#8B452F] hover:bg-[#F2EEE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Chapters</span>
              <ArrowDown className="w-3.5 h-3.5 animate-chapters-arrow" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
