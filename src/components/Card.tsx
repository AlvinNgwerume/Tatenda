import * as THREE from 'three';
import { useMemo, useRef, useState, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { CARD_WIDTH, CARD_HEIGHT, GLOBE_RADIUS } from '../data';
import type { MonographPlate } from '../types';

interface CardProps {
  plate: MonographPlate;
  position: THREE.Vector3;
  scale?: number;
  isDraggingRef: React.MutableRefObject<boolean>;
  didDragRef: React.MutableRefObject<boolean>;
  onSelect: (plate: MonographPlate) => void;
  onHover?: (plate: MonographPlate) => void;
  onHoverOut?: () => void;
}

const PHOTO_TEX_W = 480;
const PHOTO_TEX_H = 640; // Exact 3:4 portrait for sharp featured cards
const BLANK_TEX_W = 300;
const BLANK_TEX_H = 400; // Lightweight 3:4 crisp vector canvas for blank plates

// Shared decode cache so repeated URLs (e.g. Tatenda's portrait across 4 plates) decode once
const sharedImagePromises = new Map<string, Promise<HTMLImageElement | null>>();

function loadCachedImage(src: string): Promise<HTMLImageElement | null> {
  const existing = sharedImagePromises.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      sharedImagePromises.delete(src);
      resolve(null);
    };
    img.src = src;
  });

  sharedImagePromises.set(src, promise);
  return promise;
}

function renderBlankPlateCanvas(plate: MonographPlate, index: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = BLANK_TEX_W;
  canvas.height = BLANK_TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const s = BLANK_TEX_W / 540;

  // Subtle archival paper variation across the 44 open frames
  const toneShift = (index % 4) * 3;
  const topR = 242 - toneShift;
  const topG = 237 - toneShift;
  const topB = 228 - toneShift;
  const botR = 233 - toneShift;
  const botG = 227 - toneShift;
  const botB = 216 - toneShift;

  const grad = ctx.createLinearGradient(0, 0, 0, BLANK_TEX_H);
  grad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
  grad.addColorStop(1, `rgb(${botR}, ${botG}, ${botB})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, BLANK_TEX_W, BLANK_TEX_H);

  // Subtle outer margin hairline border
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.16)';
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.strokeRect(22 * s, 22 * s, BLANK_TEX_W - 44 * s, BLANK_TEX_H - 44 * s);

  // Delicate inner dashed archival mat
  ctx.save();
  ctx.setLineDash([7 * s, 9 * s]);
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.10)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.strokeRect(48 * s, 48 * s, BLANK_TEX_W - 96 * s, BLANK_TEX_H - 96 * s);
  ctx.restore();

  // Registration crosshairs at corners of inner frame
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.22)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  const ch = 12 * s;
  const pad = 48 * s;
  const corners = [
    [pad, pad],
    [BLANK_TEX_W - pad, pad],
    [pad, BLANK_TEX_H - pad],
    [BLANK_TEX_W - pad, BLANK_TEX_H - pad],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx - ch, cy);
    ctx.lineTo(cx + ch, cy);
    ctx.moveTo(cx, cy - ch);
    ctx.lineTo(cx, cy + ch);
    ctx.stroke();
  }

  // Quiet accession header at top
  ctx.fillStyle = 'rgba(99, 92, 82, 0.68)';
  ctx.textAlign = 'center';
  ctx.font = `400 ${Math.round(18 * s)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.fillText(plate.accession, BLANK_TEX_W / 2, 112 * s);

  // Centered age milestone or open plate number
  ctx.fillStyle = 'rgba(28, 25, 23, 0.44)';
  if (plate.isAnnualMilestone) {
    ctx.font = `500 ${Math.round(108 * s)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(plate.label, BLANK_TEX_W / 2, BLANK_TEX_H / 2 + 12 * s);
    ctx.fillStyle = 'rgba(99, 92, 82, 0.68)';
    ctx.font = `400 ${Math.round(20 * s)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillText(`YEAR ${String(plate.ageYear).padStart(2, '0')}`, BLANK_TEX_W / 2, BLANK_TEX_H / 2 + 64 * s);
  } else {
    ctx.font = `400 ${Math.round(84 * s)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(plate.label, BLANK_TEX_W / 2, BLANK_TEX_H / 2 + 12 * s);
  }

  // Minimal plus mark signaling uploadable future slot
  const plusY = BLANK_TEX_H - 138 * s;
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.25)';
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.beginPath();
  ctx.moveTo(BLANK_TEX_W / 2 - 14 * s, plusY);
  ctx.lineTo(BLANK_TEX_W / 2 + 14 * s, plusY);
  ctx.moveTo(BLANK_TEX_W / 2, plusY - 14 * s);
  ctx.lineTo(BLANK_TEX_W / 2, plusY + 14 * s);
  ctx.stroke();

  // Footer caption
  ctx.fillStyle = 'rgba(99, 92, 82, 0.62)';
  ctx.font = `500 ${Math.round(16 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('Reserved Plate', BLANK_TEX_W / 2, BLANK_TEX_H - 88 * s);

  return canvas;
}

function renderPhotoPlateCanvas(img: HTMLImageElement, plate: MonographPlate): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_TEX_W;
  canvas.height = PHOTO_TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const s = PHOTO_TEX_W / 540;

  // Base warm archival mount
  ctx.fillStyle = '#F2EEE6';
  ctx.fillRect(0, 0, PHOTO_TEX_W, PHOTO_TEX_H);

  // Portrait-aware cover crop into exact 3:4 full-bleed frame
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;
  const targetRatio = PHOTO_TEX_W / PHOTO_TEX_H;
  const srcRatio = srcW / srcH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  if (srcRatio > targetRatio) {
    sw = srcH * targetRatio;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / targetRatio;
    sy = Math.max(0, (srcH - sh) * 0.22);
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, PHOTO_TEX_W, PHOTO_TEX_H);

  // Subtle measured scrim on bottom edge for crisp milestone typography
  const scrim = ctx.createLinearGradient(0, PHOTO_TEX_H * 0.66, 0, PHOTO_TEX_H);
  scrim.addColorStop(0, 'rgba(20, 17, 15, 0)');
  scrim.addColorStop(0.55, 'rgba(20, 17, 15, 0.42)');
  scrim.addColorStop(1, 'rgba(20, 17, 15, 0.78)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, PHOTO_TEX_H * 0.62, PHOTO_TEX_W, PHOTO_TEX_H * 0.38);

  // Fine inner border framing the photograph
  ctx.strokeStyle = plate.isHighlighted
    ? 'rgba(250, 249, 245, 0.52)'
    : 'rgba(250, 249, 245, 0.3)';
  ctx.lineWidth = Math.max(1.5, (plate.isHighlighted ? 3 : 2) * s);
  ctx.strokeRect(14 * s, 14 * s, PHOTO_TEX_W - 28 * s, PHOTO_TEX_H - 28 * s);

  // Crisp milestone label rendered directly on the sphere card
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FAF9F5';
  ctx.font = `500 ${Math.round(54 * s)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(plate.label, 34 * s, PHOTO_TEX_H - 48 * s);

  ctx.fillStyle = 'rgba(250, 249, 245, 0.86)';
  ctx.font = `400 ${Math.round(18 * s)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(plate.accession, PHOTO_TEX_W - 34 * s, PHOTO_TEX_H - 52 * s);

  return canvas;
}

export default function Card({
  plate,
  position,
  scale = 1,
  isDraggingRef,
  didDragRef,
  onSelect,
  onHover,
  onHoverOut,
}: CardProps) {
  const { gl } = useThree();
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const hoveredRef = useRef(false);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  // Reset global cursor safely if unmounted while hovered
  useEffect(() => {
    return () => {
      if (hoveredRef.current) {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  const maxAnisotropy = useMemo(() => {
    try {
      return Math.min(8, gl.capabilities.getMaxAnisotropy());
    } catch {
      return 1;
    }
  }, [gl]);

  // Dispose texture cleanly whenever replaced or unmounted
  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  // Build crisp CanvasTexture only when plate data actually changes (never on hover)
  useEffect(() => {
    let active = true;

    const configureTex = (canvas: HTMLCanvasElement) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
      return tex;
    };

    if (!plate.image) {
      const blankCanvas = renderBlankPlateCanvas(plate, plate.index);
      if (active) setTexture(configureTex(blankCanvas));
      return () => {
        active = false;
      };
    }

    const imgSrc = plate.thumbnail || plate.image;
    void loadCachedImage(imgSrc).then((img) => {
      if (!active) return;
      if (img) {
        setTexture(configureTex(renderPhotoPlateCanvas(img, plate)));
      } else {
        setTexture(configureTex(renderBlankPlateCanvas(plate, plate.index)));
      }
    });

    return () => {
      active = false;
    };
  }, [plate.image, plate.thumbnail, plate.label, plate.accession, plate.isHighlighted, plate.isAnnualMilestone, plate.ageYear, plate.index, maxAnisotropy]);

  // Smooth zero-allocation hover scale + opacity lift inside useFrame
  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const isHov = hoveredRef.current && !isDraggingRef.current;

    if (meshRef.current) {
      const targetScale = isHov ? 1.055 : 1.0;
      const next = THREE.MathUtils.damp(meshRef.current.scale.x, targetScale, 12, dt);
      meshRef.current.scale.set(next, next, next);
    }

    if (materialRef.current && !plate.image) {
      const targetOpacity = isHov ? 0.98 : 0.78;
      materialRef.current.opacity = THREE.MathUtils.damp(
        materialRef.current.opacity,
        targetOpacity,
        12,
        dt
      );
    }
  });

  // Orient curved card normal outward along radial sphere vector
  const rotationQuaternion = useMemo(() => {
    const dummy = new THREE.Object3D();
    dummy.position.copy(position);
    dummy.lookAt(position.clone().multiplyScalar(2));
    return dummy.quaternion.clone();
  }, [position]);

  // Signature curved spherical card geometry (preserved from original app)
  const geometry = useMemo(() => {
    const width = CARD_WIDTH * scale;
    const height = CARD_HEIGHT * scale;
    const geo = new THREE.PlaneGeometry(width, height, 10, 12);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);

      const theta = x / GLOBE_RADIUS;
      const phi = y / GLOBE_RADIUS;

      const newX = GLOBE_RADIUS * Math.sin(theta) * Math.cos(phi);
      const newY = GLOBE_RADIUS * Math.sin(phi);
      const newZ = GLOBE_RADIUS * Math.cos(theta) * Math.cos(phi) - GLOBE_RADIUS;

      pos.setXYZ(i, newX, newY, newZ);
    }

    geo.computeVertexNormals();
    return geo;
  }, [scale]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh
      position={position}
      quaternion={rotationQuaternion}
      ref={meshRef}
      geometry={geometry}
      visible={Boolean(texture)}
      renderOrder={plate.image ? 2 : 1}
      onClick={(e) => {
        e.stopPropagation();
        if (!isDraggingRef.current && !didDragRef.current) {
          onSelect(plate);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (isDraggingRef.current) return;
        setHovered(true);
        document.body.style.cursor = 'pointer';
        onHover?.(plate);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
        onHoverOut?.();
      }}
    >
      {texture && (
        <meshBasicMaterial
          ref={materialRef}
          map={texture}
          side={THREE.DoubleSide}
          toneMapped={false}
          transparent={!plate.image}
          opacity={plate.image ? 1 : 0.78}
        />
      )}
    </mesh>
  );
}
