import type { SportId } from '../types/pjok';

export type MaterialFileKind = 'image' | 'video' | 'pdf' | 'doc' | 'other' | 'note';

export interface StoredMaterialItem {
  id: string;
  sportId: SportId;
  topicTag: string;
  title: string;
  description: string;
  kind: MaterialFileKind;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  blob?: Blob;
  externalUrl?: string;
  createdAt: number;
}

const DB_NAME = 'pjok_material_library_v1';
const STORE_NAME = 'materials';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('sportId', 'sportId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka penyimpanan lokal'));
  });
}

export function detectMaterialKind(file?: File | null): MaterialFileKind {
  if (!file) return 'note';
  const type = (file.type || '').toLowerCase();
  const name = file.name.toLowerCase();

  if (type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp|svg)$/.test(name)) {
    return 'image';
  }
  if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg|mkv)$/.test(name)) {
    return 'video';
  }
  if (type === 'application/pdf' || name.endsWith('.pdf')) {
    return 'pdf';
  }
  if (/\.(doc|docx|ppt|pptx|xls|xlsx|odt|odp|txt|rtf)$/.test(name)) {
    return 'doc';
  }
  return 'other';
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function listMaterialsBySport(sportId?: SportId): Promise<StoredMaterialItem[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = sportId ? store.index('sportId').getAll(sportId) : store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredMaterialItem[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function addMaterialItem(item: StoredMaterialItem): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan berkas materi'));
  });
}

export async function deleteMaterialItem(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus berkas materi'));
  });
}

export async function countMaterialsPerSport(): Promise<Record<SportId, number>> {
  const counts: Record<SportId, number> = {
    bola_voli: 0,
    sepak_bola: 0,
    bola_basket: 0,
    bulu_tangkis: 0,
    atletik: 0,
    senam_lantai: 0,
  };
  const all = await listMaterialsBySport();
  for (const item of all) {
    if (item.sportId in counts) counts[item.sportId] += 1;
  }
  return counts;
}
