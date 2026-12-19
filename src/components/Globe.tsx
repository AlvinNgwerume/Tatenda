import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { INITIAL_SPHERE_SLOTS } from '../data';
import type { MonographPlate } from '../types';
import Card from './Card';

export interface FocusTarget {
  x: number;
  y: number;
  restoreIdle?: boolean;
}

interface GlobeProps {
  plates: MonographPlate[];
  rotationState: React.MutableRefObject<{ x: number; y: number }>;
  velocityState: React.MutableRefObject<{ x: number; y: number }>;
  focusTargetRef: React.MutableRefObject<FocusTarget | null>;
  isDragging: React.MutableRefObject<boolean>;
  didDrag: React.MutableRefObject<boolean>;
  lastInteraction: React.MutableRefObject<number>;
  onSelect: (plate: MonographPlate) => void;
  onHover?: (plate: MonographPlate) => void;
  onHoverOut?: () => void;
}

/** Shortest angular delta between two angles in radians */
function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const IDLE_SPIN_VELOCITY = 0.0016;

export default function Globe({
  plates,
  rotationState,
  velocityState,
  focusTargetRef,
  isDragging,
  didDrag,
  lastInteraction,
  onSelect,
  onHover,
  onHoverOut,
}: GlobeProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const frameScale = dt * 60; // Frame-rate independent normalization to 60fps baseline

    if (focusTargetRef.current && !isDragging.current) {
      // Smooth exponential glide back to a target milestone or opening state
      const dx = focusTargetRef.current.x - rotationState.current.x;
      const dy = shortestAngleDelta(rotationState.current.y, focusTargetRef.current.y);
      const step = 1 - Math.exp(-5.8 * dt);

      rotationState.current.x += dx * step;
      rotationState.current.y += dy * step;
      velocityState.current.x = 0;
      velocityState.current.y = 0;

      if (Math.abs(dx) < 0.002 && Math.abs(dy) < 0.002) {
        const shouldRestoreIdle = Boolean(focusTargetRef.current.restoreIdle);
        rotationState.current.x = focusTargetRef.current.x;
        rotationState.current.y = focusTargetRef.current.y;
        focusTargetRef.current = null;
        if (shouldRestoreIdle) {
          // Return smoothly to the gentle opening ambient rotation
          velocityState.current.y = IDLE_SPIN_VELOCITY;
          lastInteraction.current = Date.now() - 2500;
        }
      }
    } else {
      // Smooth frame-rate-independent inertia & momentum rotation
      rotationState.current.x += velocityState.current.x * frameScale;
      rotationState.current.y += velocityState.current.y * frameScale;

      // Clamp pitch (X rotation) to prevent gimbal lock or uncomfortable inversion
      rotationState.current.x = Math.max(
        -Math.PI / 2.5,
        Math.min(Math.PI / 2.5, rotationState.current.x)
      );

      if (!isDragging.current) {
        // Momentum decay (exponential equivalent of 0.92 per 60fps frame)
        const friction = Math.pow(0.92, frameScale);
        velocityState.current.x *= friction;
        velocityState.current.y *= friction;

        // Ambient gentle idle spin resumes 2 seconds after last user input
        if (Date.now() - lastInteraction.current > 2000) {
          velocityState.current.y += 0.00014 * frameScale;
        }
      } else {
        // While dragging, decay sharply so rotation follows pointer deltas directly
        const dragDecay = Math.pow(0.3, frameScale);
        velocityState.current.x *= dragDecay;
        velocityState.current.y *= dragDecay;
      }
    }

    groupRef.current.rotation.x = rotationState.current.x;
    groupRef.current.rotation.y = rotationState.current.y;
  });

  return (
    <group ref={groupRef}>
      {INITIAL_SPHERE_SLOTS.map((slot) => {
        const plate = plates[slot.index];
        if (!plate) return null;
        return (
          <Card
            key={slot.index}
            plate={plate}
            position={slot.position}
            scale={plate.image ? Math.max(slot.baseScale, 1.18) : slot.baseScale}
            isDraggingRef={isDragging}
            didDragRef={didDrag}
            onSelect={onSelect}
            onHover={onHover}
            onHoverOut={onHoverOut}
          />
        );
      })}
    </group>
  );
}
