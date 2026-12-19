import type { MonographPlate } from '../types';

const DB_NAME = 'first-three-years-monograph';
const STORE_NAME = 'plates';
const DB_VERSION = 1;
const LS_FALLBACK_KEY = 'monograph_custom_plates_v1';

export type StoredPlateOverride = Partial<
  Pick<
    MonographPlate,
    'label' | 'title' | 'subtitle' | 'date' | 'location' | 'image' | 'note' | 'detail' | 'medium'
  >
> & {
  index: number;
  updatedAt: number;
};

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'index' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadPlateOverrides(): Promise<Map<number, StoredPlateOverride>> {
  const result = new Map<number, StoredPlateOverride>();
  const db = await openDb();
  if (db) {
    try {
      const rows = await new Promise<StoredPlateOverride[]>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.getAll();
        getReq.onsuccess = () => resolve(Array.isArray(getReq.result) ? getReq.result : []);
        getReq.onerror = () => resolve([]);
      });
      for (const row of rows) {
        if (row && typeof row.index === 'number') {
          result.set(row.index, row);
        }
      }
      db.close();
      return result;
    } catch {
      db.close();
    }
  }

  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredPlateOverride[];
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          if (row && typeof row.index === 'number') {
            result.set(row.index, row);
          }
        }
      }
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return result;
}

export async function savePlateOverride(override: StoredPlateOverride): Promise<void> {
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(override);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return;
    } catch {
      db.close();
    }
  }

  try {
    const existing = await loadPlateOverrides();
    existing.set(override.index, override);
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(Array.from(existing.values())));
  } catch {
    // Ignore quota errors gracefully
  }
}

export async function deletePlateOverride(index: number): Promise<void> {
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.delete(index);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      db.close();
      return;
    } catch {
      db.close();
    }
  }

  try {
    const existing = await loadPlateOverrides();
    existing.delete(index);
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(Array.from(existing.values())));
  } catch {
    // Ignore storage errors
  }
}

export async function clearAllPlateOverrides(): Promise<void> {
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      db.close();
    } catch {
      db.close();
    }
  }
  try {
    window.localStorage.removeItem(LS_FALLBACK_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Compresses an uploaded image data URL so it renders sharply on 3D sphere cards
 * and stores compactly inside IndexedDB / browser storage.
 */
export function compressImageFile(file: File, maxDimension = 1200, quality = 0.86): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => resolve(raw);
      img.onload = () => {
        const srcW = img.naturalWidth || img.width || 1;
        const srcH = img.naturalHeight || img.height || 1;
        const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
        const dstW = Math.max(1, Math.round(srcW * scale));
        const dstH = Math.max(1, Math.round(srcH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = dstW;
        canvas.height = dstH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, dstW, dstH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}
