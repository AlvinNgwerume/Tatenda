export interface MonographPlate {
  /** Zero-based index on the 48-card Fibonacci sphere */
  index: number;
  /** Unique slug ID (e.g., 'birth', 'year-1', 'plate-04') */
  id: string;
  /** Short milestone label shown on globe/tooltip (e.g., 'Birth', '@1', '@2', '@3', '04') */
  label: string;
  /** Human-readable chapter or plate title */
  title: string;
  /** Optional subtitle / poetic deck */
  subtitle?: string;
  /** Accession code (e.g., 'PL. 00') */
  accession: string;
  /** Age marker in years (0 = birth, 1 = @1, 2 = @2, 3 = @3, 4+ = future) */
  ageYear: number;
  /** Date string (freeform archival format, editable by parent) */
  date: string;
  /** Location or setting note */
  location: string;
  /** Image URL (full-size web portrait or uploaded data URL), null when blank */
  image: string | null;
  /** Lightweight thumbnail URL for 3D sphere cards and timeline previews */
  thumbnail?: string;
  /** Essay / documentary note */
  note: string;
  /** Optional brief detail (e.g., 'Weight / First word / Season') */
  detail?: string;
  /** Whether this is one of the 4 core featured highlight plates */
  isHighlighted?: boolean;
  /** Whether the user has customized/saved this plate locally */
  isCustom?: boolean;
  /** Optional camera/film note for monograph authenticity */
  medium?: string;
  /** True for Timeline-featured annual milestones (@4..@18) */
  isAnnualMilestone?: boolean;
}

export interface ChapterEntry {
  id: string;
  number: string;
  label: string;
  title: string;
  ageRange: string;
  epigraph: string;
  essay: string[];
  plateIndex: number;
  isBlank?: boolean;
}
