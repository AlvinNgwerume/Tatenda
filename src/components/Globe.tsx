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
  idleDirectionRef: React.MutableRefObject<number>;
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

export const IDLE_SPIN_VELOCITY = 0.0016; // Calm, unhurried baseline slow motion (rad / 60fps frame)
const MAX_SPIN_VELOCITY = 0.11;

export default function Globe({
  plates,
  rotationState,
  velocityState,
  idleDirectionRef,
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
          idleDirectionRef.current = 1;
          velocityState.current.y = IDLE_SPIN_VELOCITY;
          lastInteraction.current = Date.now() - 2500;
        }
      }
    } else if (isDragging.current) {
      // Direct responsive movement while grabbed; velocity is fueled in real time by pointer speed
      velocityState.current.x = Math.max(-MAX_SPIN_VELOCITY, Math.min(MAX_SPIN_VELOCITY, velocityState.current.x));
      velocityState.current.y = Math.max(-MAX_SPIN_VELOCITY, Math.min(MAX_SPIN_VELOCITY, velocityState.current.y));

      rotationState.current.x += velocityState.current.x * frameScale;
      rotationState.current.y += velocityState.current.y * frameScale;

      // Remember the viewer's intended spin direction for seamless handoff on release
      if (Math.abs(velocityState.current.y) > 0.0008) {
        idleDirectionRef.current = velocityState.current.y > 0 ? 1 : -1;
      }

      // Apply light drag settling so holding still slows immediately while dragging slowly stays slow
      const dragHoldDecay = Math.pow(0.76, frameScale);
      velocityState.current.x *= dragHoldDecay;
      velocityState.current.y *= dragHoldDecay;
    } else {
      // Free-flight inertia: fast flicks whip smoothly, slow drags drift gently,
      // and excess momentum bleeds seamlessly into the undisturbed baseline slow motion
      velocityState.current.x = Math.max(-MAX_SPIN_VELOCITY, Math.min(MAX_SPIN_VELOCITY, velocityState.current.x));
      velocityState.current.y = Math.max(-MAX_SPIN_VELOCITY, Math.min(MAX_SPIN_VELOCITY, velocityState.current.y));

      rotationState.current.x += velocityState.current.x * frameScale;
      rotationState.current.y += velocityState.current.y * frameScale;

      // Smoothly damp vertical pitch velocity to 0
      velocityState.current.x *= Math.pow(0.92, frameScale);
      if (Math.abs(velocityState.current.x) < 0.00001) {
        velocityState.current.x = 0;
      }

      // Blend horizontal velocity smoothly toward gentle continuous slow motion in the viewer's spin direction
      // Excess high speed settles naturally over ~1.4s without ever stopping dead or reversing abruptly
      const targetIdleY = IDLE_SPIN_VELOCITY * idleDirectionRef.current;
      const excessY = Math.abs(velocityState.current.y - targetIdleY);
      const blendLambda = excessY > 0.01 ? 1.8 : 1.15;
      velocityState.current.y = THREE.MathUtils.damp(
        velocityState.current.y,
        targetIdleY,
        blendLambda,
        dt
      );
    }

    // Clamp pitch (X rotation) to prevent gimbal lock or uncomfortable inversion
    rotationState.current.x = Math.max(
      -Math.PI / 2.5,
      Math.min(Math.PI / 2.5, rotationState.current.x)
    );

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
