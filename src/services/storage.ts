import {
  AppSettings,
  BackgroundTaskItem,
  Bookmark,
  BookNote,
  Collection,
  DEFAULT_APP_SETTINGS,
  DEFAULT_COLLECTIONS_LIST,
  DiagnosticEvent,
  MangaItem,
  PrivateVaultFolder,
  PrivateVaultItemMeta,
  Series,
  VideoFolder,
  VideoItem
} from '../types/kuro';

const KEYS = {
  SETTINGS: 'kuro_settings_v2',
  MANGAS: 'kuro_mangas_v2',
  SERIES: 'kuro_series_v2',
  COLLECTIONS: 'kuro_collections_v2',
  BOOKMARKS: 'kuro_bookmarks_v2',
  NOTES: 'kuro_notes_v2',
  VIDEOS: 'kuro_videos_v2',
  VIDEO_FOLDERS: 'kuro_video_folders_v2',
  VAULT_FOLDERS: 'kuro_vault_folders_v2',
  VAULT_ITEMS: 'kuro_vault_items_v2',
  VAULT_HASH: 'kuro_vault_auth_v2',
  TASKS: 'kuro_bg_tasks_v2',
  DIAGNOSTICS: 'kuro_diagnostics_v2'
};

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota issues
  }
}

export const KuroStore = {
  loadSettings(): AppSettings {
    const saved = loadJson<Partial<AppSettings>>(KEYS.SETTINGS, {});
    return {
      ...DEFAULT_APP_SETTINGS,
      ...saved,
      readerSettings: {
        ...DEFAULT_APP_SETTINGS.readerSettings,
        ...(saved.readerSettings || {})
      },
      customThemeColors: {
        ...DEFAULT_APP_SETTINGS.customThemeColors,
        ...(saved.customThemeColors || {})
      },
      // Ensure AdGuard protection defaults to active unless user explicitly toggled it off
      adGuardDnsEnabled: saved.adGuardDnsEnabled !== undefined ? saved.adGuardDnsEnabled : true,
      adGuardBlockPopups: saved.adGuardBlockPopups !== undefined ? saved.adGuardBlockPopups : true
    };
  },
  saveSettings: (s: AppSettings) => saveJson(KEYS.SETTINGS, s),

  loadMangas: (): MangaItem[] => loadJson<MangaItem[]>(KEYS.MANGAS, []),
  saveMangas: (m: MangaItem[]) => saveJson(KEYS.MANGAS, m),

  loadSeries: (): Series[] => loadJson<Series[]>(KEYS.SERIES, []),
  saveSeries: (s: Series[]) => saveJson(KEYS.SERIES, s),

  loadCollections: (): Collection[] => loadJson<Collection[]>(KEYS.COLLECTIONS, DEFAULT_COLLECTIONS_LIST),
  saveCollections: (c: Collection[]) => saveJson(KEYS.COLLECTIONS, c),

  loadBookmarks: (): Bookmark[] => loadJson<Bookmark[]>(KEYS.BOOKMARKS, []),
  saveBookmarks: (b: Bookmark[]) => saveJson(KEYS.BOOKMARKS, b),

  loadNotes: (): BookNote[] => loadJson<BookNote[]>(KEYS.NOTES, []),
  saveNotes: (n: BookNote[]) => saveJson(KEYS.NOTES, n),

  loadVideos: (): VideoItem[] => loadJson<VideoItem[]>(KEYS.VIDEOS, []),
  saveVideos: (v: VideoItem[]) => saveJson(KEYS.VIDEOS, v),

  loadVideoFolders: (): VideoFolder[] => loadJson<VideoFolder[]>(KEYS.VIDEO_FOLDERS, []),
  saveVideoFolders: (f: VideoFolder[]) => saveJson(KEYS.VIDEO_FOLDERS, f),

  loadVaultFolders: (): PrivateVaultFolder[] => loadJson<PrivateVaultFolder[]>(KEYS.VAULT_FOLDERS, []),
  saveVaultFolders: (f: PrivateVaultFolder[]) => saveJson(KEYS.VAULT_FOLDERS, f),

  loadVaultItems: (): PrivateVaultItemMeta[] => loadJson<PrivateVaultItemMeta[]>(KEYS.VAULT_ITEMS, []),
  saveVaultItems: (i: PrivateVaultItemMeta[]) => saveJson(KEYS.VAULT_ITEMS, i),

  loadVaultAuth: (): { saltB64: string; verifierB64: string } | null =>
    loadJson<{ saltB64: string; verifierB64: string } | null>(KEYS.VAULT_HASH, null),
  saveVaultAuth: (auth: { saltB64: string; verifierB64: string } | null) => {
    if (!auth) localStorage.removeItem(KEYS.VAULT_HASH);
    else saveJson(KEYS.VAULT_HASH, auth);
  },

  loadTasks: (): BackgroundTaskItem[] => loadJson<BackgroundTaskItem[]>(KEYS.TASKS, []),
  saveTasks: (t: BackgroundTaskItem[]) => saveJson(KEYS.TASKS, t),

  loadDiagnostics: (): DiagnosticEvent[] => loadJson<DiagnosticEvent[]>(KEYS.DIAGNOSTICS, []),
  saveDiagnostics: (d: DiagnosticEvent[]) => saveJson(KEYS.DIAGNOSTICS, d.slice(0, 120)),

  clearAll() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  }
};

// IndexedDB Binary Content Store for manga pages, books, videos, and encrypted vault payloads
const DB_NAME = 'kuro_binary_db';
const DB_VERSION = 1;
const STORE_BLOBS = 'blobs';

export interface StoredMangaContent {
  kind: 'manga-pages';
  pages: Blob[];
}

export interface StoredBookContent {
  kind: 'book-chapters';
  chapters: Array<{ title: string; html: string; text: string }>;
  rawFile?: Blob;
}

export interface StoredPdfContent {
  kind: 'pdf';
  file: Blob;
}

export interface StoredVideoContent {
  kind: 'video';
  file: Blob;
}

export interface StoredVaultBlob {
  kind: 'vault-encrypted';
  ivB64: string;
  ciphertext: ArrayBuffer;
  thumbIvB64?: string;
  thumbCiphertext?: ArrayBuffer;
}

export type KuroBinaryRecord =
  | StoredMangaContent
  | StoredBookContent
  | StoredPdfContent
  | StoredVideoContent
  | StoredVaultBlob;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const KuroBinaryDb = {
  async put(key: string, value: KuroBinaryRecord): Promise<void> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async get<T extends KuroBinaryRecord = KuroBinaryRecord>(key: string): Promise<T | null> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  },

  async remove(key: string): Promise<void> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async clearAll(): Promise<void> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
};
