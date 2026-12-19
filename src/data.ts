const TATENDA_PORTRAIT_URL = '/assets/tatenda-portrait.jpg';
const TATENDA_THUMB_URL = '/assets/tatenda-card.jpg';
import { generateFibonacciSphere } from './utils/math';
import type { ChapterEntry, MonographPlate } from './types';
import type { StoredPlateOverride } from './utils/storage';

export const GLOBE_RADIUS = 6.2;
export const CARD_WIDTH = 1.78;
export const CARD_HEIGHT = 2.37; // Exact 3:4 archival portrait proportion
export const TOTAL_CARDS = 48;

/**
 * Deterministic pseudo-random helper so plate scales stay consistent across sessions
 * and never jitter when re-rendering.
 */
function seededUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Precomputed Fibonacci sphere positions and front-facing selection indices
 * for the four highlighted milestone plates (Birth, @1, @2, @3).
 */
export interface SphereSlotMeta {
  index: number;
  position: ReturnType<typeof generateFibonacciSphere>[number];
  baseScale: number;
  azimuth: number;
  elevation: number;
}

export const SPHERE_POSITIONS = generateFibonacciSphere(TOTAL_CARDS, GLOBE_RADIUS);

/**
 * Four carefully spaced equatorial indices around the sphere so Birth, @1, @2, and @3
 * form a balanced visual band across the front/sides and can be reached gracefully
 * while spinning or via quick-focus jump controls.
 */
export const FEATURED_INDICES = {
  birth: 20, // Equatorial band
  age1: 23,  // Equatorial band
  age2: 26,  // Equatorial band
  age3: 29,  // Equatorial band
} as const;

const HIGHLIGHT_SET = new Set<number>(Object.values(FEATURED_INDICES));

export const INITIAL_SPHERE_SLOTS: SphereSlotMeta[] = SPHERE_POSITIONS.map((pos, i) => {
  const azimuth = Math.atan2(pos.x, pos.z);
  const elevation = Math.asin(Math.max(-1, Math.min(1, pos.y / GLOBE_RADIUS)));
  const isFeatured = HIGHLIGHT_SET.has(i);
  return {
    index: i,
    position: pos,
    // Highlighted plates are slightly larger; blank archival plates stay subtly uneven
    baseScale: isFeatured ? 1.24 : 0.68 + seededUnit(i + 1) * 0.42,
    azimuth,
    elevation,
  };
});

/**
 * Compute target globe rotation { x, y } that centers a given sphere slot directly
 * in front of the camera (along +Z).
 */
export function getRotationForSlot(index: number): { x: number; y: number } {
  const pos = SPHERE_POSITIONS[index];
  if (!pos) return { x: 0, y: 0 };
  const targetY = -Math.atan2(pos.x, pos.z);
  const horiz = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
  const rawX = Math.atan2(pos.y, horiz);
  const targetX = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, rawX));
  return { x: targetX, y: targetY };
}

/**
 * Default seed plates: 4 curated documentary plates (Birth, @1, @2, @3)
 * and 44 intentionally blank archival plates waiting to be added as he grows.
 */
export function buildDefaultPlates(): MonographPlate[] {
  const plates: MonographPlate[] = [];

  // Map non-featured slots neatly to upcoming annual milestones (@4..@18)
  // plus open numbered archival plates for intervening moments.
  const annualSlots: Array<{ ageYear: number; label: string; title: string }> = [
    { ageYear: 4, label: '@4', title: 'Year Four' },
    { ageYear: 5, label: '@5', title: 'Year Five' },
    { ageYear: 6, label: '@6', title: 'Year Six' },
    { ageYear: 7, label: '@7', title: 'Year Seven' },
    { ageYear: 8, label: '@8', title: 'Year Eight' },
    { ageYear: 9, label: '@9', title: 'Year Nine' },
    { ageYear: 10, label: '@10', title: 'Year Ten' },
    { ageYear: 11, label: '@11', title: 'Year Eleven' },
    { ageYear: 12, label: '@12', title: 'Year Twelve' },
    { ageYear: 13, label: '@13', title: 'Year Thirteen' },
    { ageYear: 14, label: '@14', title: 'Year Fourteen' },
    { ageYear: 15, label: '@15', title: 'Year Fifteen' },
    { ageYear: 16, label: '@16', title: 'Year Sixteen' },
    { ageYear: 17, label: '@17', title: 'Year Seventeen' },
    { ageYear: 18, label: '@18', title: 'Year Eighteen' },
  ];

  let annualCursor = 0;

  for (let i = 0; i < TOTAL_CARDS; i++) {
    if (i === FEATURED_INDICES.birth) {
      plates.push({
        index: i,
        id: 'birth',
        label: 'Birth',
        title: 'Arrival',
        subtitle: 'Day Zero — First Morning Light',
        accession: 'PL. 00',
        ageYear: 0,
        date: 'Year 0 · Day 1',
        location: 'Home Bedroom, Unbleached Linen',
        image: TATENDA_PORTRAIT_URL,
        thumbnail: TATENDA_THUMB_URL,
        note: 'Five curled fingers resting across an open palm before the world asked for a name. The room held only quiet breathing, soft morning light filtering across rumpled linen, and the weight of a beginning too large for language.',
        detail: 'Opening plate — Edit date, place, or memory anytime.',
        isHighlighted: true,
        medium: '35mm archival plate · Natural window light',
        isAnnualMilestone: true,
      });
      continue;
    }

    if (i === FEATURED_INDICES.age1) {
      plates.push({
        index: i,
        id: 'age-1',
        label: '@1',
        title: 'First Light at the Window',
        subtitle: 'Twelve Months — Standing Steady',
        accession: 'PL. 01',
        ageYear: 1,
        date: 'Age 1 · First Autumn',
        location: 'North Window Bench',
        image: TATENDA_PORTRAIT_URL,
        thumbnail: TATENDA_THUMB_URL,
        note: 'By the end of the first year, the sill became a compass. He pulled himself upright without looking back, palm pressed flat against cool glass, studying the slow movement of wind through the garden beyond.',
        detail: 'First unassisted steps and endless curiosity for morning shadows.',
        isHighlighted: true,
        medium: '35mm archival plate · Morning daylight',
        isAnnualMilestone: true,
      });
      continue;
    }

    if (i === FEATURED_INDICES.age2) {
      plates.push({
        index: i,
        id: 'age-2',
        label: '@2',
        title: 'The Garden Path',
        subtitle: 'Twenty-Four Months — Language & Motion',
        accession: 'PL. 02',
        ageYear: 2,
        date: 'Age 2 · Late Afternoon',
        location: 'Limestone Garden Walk',
        image: TATENDA_PORTRAIT_URL,
        thumbnail: TATENDA_THUMB_URL,
        note: 'A wooden boat carried like a serious errand down uneven stones. Year two brought full sentences, barefoot confidence, and an insistence on walking ahead to inspect every fern and puddle along the way.',
        detail: 'Favorite object: small cedar sailboat with cotton rigging.',
        isHighlighted: true,
        medium: '35mm archival plate · Open overcast light',
        isAnnualMilestone: true,
      });
      continue;
    }

    if (i === FEATURED_INDICES.age3) {
      plates.push({
        index: i,
        id: 'age-3',
        label: '@3',
        title: 'Stillness Before the Next Question',
        subtitle: 'Thirty-Six Months — The Present Chapter',
        accession: 'PL. 03',
        ageYear: 3,
        date: 'Age 3 · Present Day',
        location: 'East Room, Bentwood Chair',
        image: TATENDA_PORTRAIT_URL,
        thumbnail: TATENDA_THUMB_URL,
        note: 'At three, stillness arrives in sudden, deliberate pauses. Seated by the tall curtain as late afternoon cross-lights the plaster wall, he watches the street quietly—already rehearsing the next question about how everything works.',
        detail: 'Current chapter — Forty-four plates remain open for the years ahead.',
        isHighlighted: true,
        medium: '35mm archival plate · Raking afternoon light',
        isAnnualMilestone: true,
      });
      continue;
    }

    // Reserve clean annual milestone labels (@4 through @18) on evenly spaced non-featured indices
    const isDesignatedAnnual =
      i >= 30 && i < 45 && annualCursor < annualSlots.length;

    if (isDesignatedAnnual) {
      const slot = annualSlots[annualCursor++];
      const acc = `PL. ${String(slot.ageYear).padStart(2, '0')}`;
      plates.push({
        index: i,
        id: `age-${slot.ageYear}`,
        label: slot.label,
        title: `${slot.title} — Reserved`,
        accession: acc,
        ageYear: slot.ageYear,
        date: `Age ${slot.ageYear} · Unrecorded`,
        location: 'To be added',
        image: null,
        note: `This archival frame is reserved for a photograph and reflection from his ${slot.title.toLowerCase()}. Select this plate to upload a portrait and record the season.`,
        isHighlighted: false,
        isAnnualMilestone: true,
      });
      continue;
    }

    const plateNumber = String(i + 1).padStart(2, '0');
    plates.push({
      index: i,
      id: `plate-${plateNumber}`,
      label: plateNumber,
      title: `Open Frame ${plateNumber}`,
      accession: `ARC. ${plateNumber}`,
      ageYear: 4 + (i % 15),
      date: 'Open slot',
      location: 'To be added',
      image: null,
      note: 'An unexposed archival plate held open on the sphere for an ordinary afternoon, a trip, or a small turning point still to come.',
      isHighlighted: false,
      isAnnualMilestone: false,
    });
  }

  return plates;
}

export function mergePlatesWithOverrides(
  base: MonographPlate[],
  overrides: Map<number, StoredPlateOverride>
): MonographPlate[] {
  return base.map((plate) => {
    const ov = overrides.get(plate.index);
    if (!ov) return plate;
    return {
      ...plate,
      label: ov.label ?? plate.label,
      title: ov.title ?? plate.title,
      subtitle: ov.subtitle ?? plate.subtitle,
      date: ov.date ?? plate.date,
      location: ov.location ?? plate.location,
      image: ov.image !== undefined ? ov.image : plate.image,
      thumbnail: ov.image !== undefined ? (ov.image || undefined) : plate.thumbnail,
      note: ov.note ?? plate.note,
      detail: ov.detail ?? plate.detail,
      medium: ov.medium ?? plate.medium,
      isCustom: true,
    };
  });
}

export const MONOGRAPH_CHAPTERS: ChapterEntry[] = [
  {
    id: 'chapter-birth',
    number: '00',
    label: 'Birth',
    title: 'Before Words, Only Light',
    ageRange: 'Day 0 — Week 12',
    epigraph: '“Every archive begins with a single quiet frame that refuses to rush.”',
    essay: [
      'Those first weeks measured time differently—not by hours on the wall, but by shifts in window light across unbleached cotton. Sound narrowed to breathing, soft floorboards, and the low hum of morning before the street woke up.',
      'This opening plate holds the smallest scale in the entire monograph: a hand folded softly around a thumb, unaware of how much space it would soon learn to fill. Everything else in the sphere orbits outward from this quiet point of origin.',
    ],
    plateIndex: FEATURED_INDICES.birth,
  },
  {
    id: 'chapter-one',
    number: '01',
    label: '@1',
    title: 'Vertical Horizons',
    ageRange: 'Months 12 — 23',
    epigraph: '“Standing up changed the geometry of every room in the house.”',
    essay: [
      'Once he could balance beside the sill, the floor stopped being the whole world. Windowsills, chair rails, and brass latches suddenly became landmarks worthy of daily study.',
      'We kept the camera slow and unobtrusive, favoring backs turned toward daylight and fingers reaching toward glass. The portrait here preserves the moment curiosity shifted from passive observation to deliberate reach.',
    ],
    plateIndex: FEATURED_INDICES.age1,
  },
  {
    id: 'chapter-two',
    number: '02',
    label: '@2',
    title: 'Distance & Small Errands',
    ageRange: 'Months 24 — 35',
    epigraph: '“A wooden boat carried down a garden path contains an entire ocean.”',
    essay: [
      'Year two introduced velocity. Sentences braided together out of nowhere, pockets filled with smooth stones, and short walks stretched into forty-minute expeditions across limestone and ivy.',
      'What stands out most in looking back at these frames is his posture: slightly leaning forward, sure of the ground beneath bare feet, holding fast to the things he considers essential.',
    ],
    plateIndex: FEATURED_INDICES.age2,
  },
  {
    id: 'chapter-three',
    number: '03',
    label: '@3',
    title: 'The Present Pause',
    ageRange: 'Age 3 — Ongoing',
    epigraph: '“At three, wonder becomes deliberate—and the questions arrive faster than answers.”',
    essay: [
      'This fourth highlighted plate marks where the monograph currently rests. Three years in, the boy who once fit inside a forearm now sits tall in a bentwood chair, reading the movement of shadows across the plaster wall with unmistakable composure.',
      'Forty-four surrounding slots on the sphere remain intentionally blank. They are not missing pieces; they are empty pages left in the binding so this record can grow unhurriedly alongside him.',
    ],
    plateIndex: FEATURED_INDICES.age3,
  },
];

export const FUTURE_CHAPTER_SIGNATURES = [
  { number: '04', label: '@4', title: 'Year Four', subtitle: 'Open signature — awaiting first portrait', ageYear: 4 },
  { number: '05', label: '@5', title: 'Year Five', subtitle: 'Open signature — first school season', ageYear: 5 },
  { number: '06', label: '@6', title: 'Year Six', subtitle: 'Open signature — early reading & sketches', ageYear: 6 },
];
