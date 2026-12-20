export interface FamilyVideoEntry {
  id: string;
  reelNumber: string;
  memberName: string;
  relationship: string;
  title: string;
  date: string;
  message: string;
  /** Uploaded local video stored directly as Blob in IndexedDB (preferred for offline/no-server) */
  videoBlob?: Blob | null;
  videoFileName?: string;
  videoMimeType?: string;
  /** Optional external URL (YouTube, Vimeo, or direct .mp4/.webm URL) */
  videoUrl?: string;
  updatedAt: number;
  isDefaultSlot?: boolean;
}

const VIDEO_DB_NAME = 'tatenda-family-videos';
const VIDEO_STORE_NAME = 'videos';
const VIDEO_DB_VERSION = 1;

export const DEFAULT_FAMILY_VIDEO_SLOTS: FamilyVideoEntry[] = [
  {
    id: 'video-mom',
    reelNumber: '01',
    memberName: 'Mom',
    relationship: 'Mother',
    title: 'A Letter From Mom',
    date: 'Open · Ready to record',
    message: 'A personal video message from Mom welcoming Tatenda to his monograph and sharing wishes for the years ahead.',
    isDefaultSlot: true,
    updatedAt: 0,
  },
  {
    id: 'video-dad',
    reelNumber: '02',
    memberName: 'Dad',
    relationship: 'Father',
    title: 'Words From Dad',
    date: 'Open · Ready to record',
    message: 'Reflections, stories, and advice from Dad—ready to play whenever Tatenda wants to hear them.',
    isDefaultSlot: true,
    updatedAt: 0,
  },
  {
    id: 'video-gogo',
    reelNumber: '03',
    memberName: 'Gogo',
    relationship: 'Grandmother',
    title: 'Blessings From Gogo',
    date: 'Open · Ready to record',
    message: 'Family history, laughter, and blessings recorded by Gogo for Tatenda to keep forever.',
    isDefaultSlot: true,
    updatedAt: 0,
  },
  {
    id: 'video-uncles',
    reelNumber: '04',
    memberName: 'Uncles',
    relationship: 'Family',
    title: 'Messages From Uncles',
    date: 'Open · Ready to record',
    message: 'Jokes, encouragement, and memories from Tatenda’s uncles.',
    isDefaultSlot: true,
    updatedAt: 0,
  },
  {
    id: 'video-aunties',
    reelNumber: '05',
    memberName: 'Aunties & Cousins',
    relationship: 'Extended Family',
    title: 'Voices From Home',
    date: 'Open · Ready to record',
    message: 'A reel held open for aunties, cousins, and close family friends to send their love.',
    isDefaultSlot: true,
    updatedAt: 0,
  },
  {
    id: 'video-future',
    reelNumber: '06',
    memberName: 'Future Message',
    relationship: 'Milestone Reel',
    title: 'For Your Next Birthday',
    date: 'Open · Year 4 & beyond',
    message: 'Reserved for an upcoming birthday toast or turning point still to come.',
    isDefaultSlot: true,
    updatedAt: 0,
  },
];

function openVideoDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(VIDEO_DB_NAME, VIDEO_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(VIDEO_STORE_NAME)) {
          db.createObjectStore(VIDEO_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadFamilyVideos(): Promise<FamilyVideoEntry[]> {
  const db = await openVideoDb();
  if (!db) return [];
  try {
    const rows = await new Promise<FamilyVideoEntry[]>((resolve) => {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readonly');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      const getReq = store.getAll();
      getReq.onsuccess = () => resolve(Array.isArray(getReq.result) ? getReq.result : []);
      getReq.onerror = () => resolve([]);
    });
    db.close();
    return rows;
  } catch {
    db.close();
    return [];
  }
}

export async function saveFamilyVideo(entry: FamilyVideoEntry): Promise<void> {
  const db = await openVideoDb();
  if (!db) {
    throw new Error('Browser storage is unavailable for saving videos.');
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(VIDEO_STORE_NAME, 'readwrite');
    tx.objectStore(VIDEO_STORE_NAME).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not save video.'));
  });
  db.close();
}

export async function deleteFamilyVideo(id: string): Promise<void> {
  const db = await openVideoDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readwrite');
      tx.objectStore(VIDEO_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } finally {
    db.close();
  }
}

export function mergeFamilyVideosWithDefaults(
  saved: FamilyVideoEntry[]
): FamilyVideoEntry[] {
  const savedMap = new Map<string, FamilyVideoEntry>();
  for (const item of saved) {
    if (item?.id) savedMap.set(item.id, item);
  }

  const mergedDefaults = DEFAULT_FAMILY_VIDEO_SLOTS.map((slot) => {
    const override = savedMap.get(slot.id);
    if (!override) return slot;
    savedMap.delete(slot.id);
    return {
      ...slot,
      ...override,
      isDefaultSlot: true,
    };
  });

  // Append any extra custom family reels added by the user
  const extras = Array.from(savedMap.values()).sort((a, b) => a.updatedAt - b.updatedAt);
  return [...mergedDefaults, ...extras];
}

/**
 * Safely parse a pasted video URL into either an iframe embed (YouTube / Vimeo)
 * or a direct playable video URL (.mp4 / .webm / .mov), rejecting unsafe schemes.
 */
export function parseSafeVideoEmbed(
  rawUrl?: string
): { kind: 'iframe' | 'video'; src: string } | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube standard, short, and shorts URLs
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const vParam = parsed.searchParams.get('v');
    if (vParam && /^[A-Za-z0-9_-]{6,15}$/.test(vParam)) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${vParam}` };
    }
    const shortsMatch = parsed.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,15})/);
    if (shortsMatch) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${shortsMatch[1]}` };
    }
    const embedMatch = parsed.pathname.match(/^\/embed\/([A-Za-z0-9_-]{6,15})/);
    if (embedMatch) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${embedMatch[1]}` };
    }
  }
  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (/^[A-Za-z0-9_-]{6,15}$/.test(id)) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}` };
    }
  }

  // Vimeo URLs
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/(\d{6,12})/);
    if (match) {
      return { kind: 'iframe', src: `https://player.vimeo.com/video/${match[1]}` };
    }
  }

  // Direct video file link
  return { kind: 'video', src: parsed.toString() };
}
