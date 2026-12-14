import { useCallback, useEffect, useMemo, useState } from 'react';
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
  NavTab,
  PRESET_PALETTES,
  PrivateVaultFolder,
  PrivateVaultItemMeta,
  Series,
  SortOption,
  SupportedFormat,
  VideoFolder,
  VideoItem,
  ViewMode,
  ReadingStatus,
  isBookFormat,
  isMangaFormat
} from '../types/kuro';
import { KuroBinaryDb, KuroStore } from '../services/storage';
import { resolveStrings } from '../theme/strings';

export interface LibraryFilters {
  searchQuery: string;
  selectedFormat: SupportedFormat | 'all';
  selectedStatus: ReadingStatus | 'all';
  selectedCollectionId: string | null;
  selectedStorage: 'all' | 'internal' | 'reference';
  favoritesOnly: boolean;
}

export function useKuroState() {
  const [settings, setSettings] = useState<AppSettings>(() => KuroStore.loadSettings());
  const [mangas, setMangas] = useState<MangaItem[]>(() => KuroStore.loadMangas());
  const [series, setSeries] = useState<Series[]>(() => KuroStore.loadSeries());
  const [collections, setCollections] = useState<Collection[]>(() => KuroStore.loadCollections());
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => KuroStore.loadBookmarks());
  const [notes, setNotes] = useState<BookNote[]>(() => KuroStore.loadNotes());
  const [videos, setVideos] = useState<VideoItem[]>(() => KuroStore.loadVideos());
  const [videoFolders, setVideoFolders] = useState<VideoFolder[]>(() => KuroStore.loadVideoFolders());
  const [vaultFolders, setVaultFolders] = useState<PrivateVaultFolder[]>(() => KuroStore.loadVaultFolders());
  const [vaultItems, setVaultItems] = useState<PrivateVaultItemMeta[]>(() => KuroStore.loadVaultItems());
  const [vaultAuth, setVaultAuth] = useState<{ saltB64: string; verifierB64: string } | null>(() =>
    KuroStore.loadVaultAuth()
  );
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [tasks, setTasks] = useState<BackgroundTaskItem[]>(() => KuroStore.loadTasks());
  const [diagnostics, setDiagnostics] = useState<DiagnosticEvent[]>(() => KuroStore.loadDiagnostics());

  const [activeTab, setActiveTab] = useState<NavTab>('HOME');
  const [libraryShelf, setLibraryShelf] = useState<'all' | 'manga' | 'books'>('all');
  const [filters, setFilters] = useState<LibraryFilters>({
    searchQuery: '',
    selectedFormat: 'all',
    selectedStatus: 'all',
    selectedCollectionId: null,
    selectedStorage: 'all',
    favoritesOnly: false
  });

  const [toast, setToast] = useState<{ message: string; kind?: 'info' | 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, kind: 'info' | 'success' | 'error' = 'info') => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist slices
  useEffect(() => KuroStore.saveSettings(settings), [settings]);
  useEffect(() => KuroStore.saveMangas(mangas), [mangas]);
  useEffect(() => KuroStore.saveSeries(series), [series]);
  useEffect(() => KuroStore.saveCollections(collections), [collections]);
  useEffect(() => KuroStore.saveBookmarks(bookmarks), [bookmarks]);
  useEffect(() => KuroStore.saveNotes(notes), [notes]);
  useEffect(() => KuroStore.saveVideos(videos), [videos]);
  useEffect(() => KuroStore.saveVideoFolders(videoFolders), [videoFolders]);
  useEffect(() => KuroStore.saveVaultFolders(vaultFolders), [vaultFolders]);
  useEffect(() => KuroStore.saveVaultItems(vaultItems), [vaultItems]);
  useEffect(() => KuroStore.saveTasks(tasks), [tasks]);
  useEffect(() => KuroStore.saveDiagnostics(diagnostics), [diagnostics]);

  // Sync Theme CSS Variables to :root
  useEffect(() => {
    const root = document.documentElement;
    let resolvedTheme = settings.theme;
    if (resolvedTheme === 'system') {
      resolvedTheme = window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }

    if (settings.useCustomColors) {
      const c = settings.customThemeColors;
      root.style.setProperty('--kuro-bg-base', c.background);
      root.style.setProperty('--kuro-bg-surface', c.background);
      root.style.setProperty('--kuro-bg-card', c.cards);
      root.style.setProperty('--kuro-bg-elevated', c.elevated);
      root.style.setProperty('--kuro-bg-input', c.background);
      root.style.setProperty('--kuro-border', c.borders);
      root.style.setProperty('--kuro-border-subtle', c.borders);
      root.style.setProperty('--kuro-text-primary', c.textPrimary);
      root.style.setProperty('--kuro-text-secondary', c.textSecondary);
      root.style.setProperty('--kuro-text-muted', c.textSecondary);
      root.style.setProperty('--kuro-accent', c.primary);
      root.style.setProperty('--kuro-accent-secondary', c.secondary);
      root.style.setProperty('--kuro-accent-subtle', `${c.primary}33`);
      if (c.background.toLowerCase().startsWith('#f')) {
        root.classList.remove('dark');
      } else {
        root.classList.add('dark');
      }
      return;
    }

    if (resolvedTheme === 'light') {
      root.classList.remove('dark');
      const c = PRESET_PALETTES.find((p) => p.id === 'solar')!.colors;
      root.style.setProperty('--kuro-bg-base', '#F8FAFC');
      root.style.setProperty('--kuro-bg-surface', '#FFFFFF');
      root.style.setProperty('--kuro-bg-card', '#FFFFFF');
      root.style.setProperty('--kuro-bg-elevated', '#F1F5F9');
      root.style.setProperty('--kuro-bg-input', '#F1F5F9');
      root.style.setProperty('--kuro-border', '#E2E8F0');
      root.style.setProperty('--kuro-border-subtle', '#CBD5E1');
      root.style.setProperty('--kuro-text-primary', '#0F172A');
      root.style.setProperty('--kuro-text-secondary', '#334155');
      root.style.setProperty('--kuro-text-muted', '#64748B');
      root.style.setProperty('--kuro-accent', settings.accentColor || c.primary);
      root.style.setProperty('--kuro-accent-secondary', '#6D28D9');
      root.style.setProperty('--kuro-accent-subtle', `${settings.accentColor || '#7C3AED'}26`);
    } else if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      root.style.setProperty('--kuro-bg-base', '#0B0C10');
      root.style.setProperty('--kuro-bg-surface', '#12141C');
      root.style.setProperty('--kuro-bg-card', '#171923');
      root.style.setProperty('--kuro-bg-elevated', '#202330');
      root.style.setProperty('--kuro-bg-input', '#0F1118');
      root.style.setProperty('--kuro-border', '#262936');
      root.style.setProperty('--kuro-border-subtle', '#323646');
      root.style.setProperty('--kuro-text-primary', '#F4F5F8');
      root.style.setProperty('--kuro-text-secondary', '#B1B7C9');
      root.style.setProperty('--kuro-text-muted', '#798096');
      root.style.setProperty('--kuro-accent', settings.accentColor || '#8B5CF6');
      root.style.setProperty('--kuro-accent-secondary', '#A78BFA');
      root.style.setProperty('--kuro-accent-subtle', `${settings.accentColor || '#8B5CF6'}33`);
    } else {
      // AMOLED default
      root.classList.add('dark');
      root.style.setProperty('--kuro-bg-base', '#000000');
      root.style.setProperty('--kuro-bg-surface', '#08090D');
      root.style.setProperty('--kuro-bg-card', '#0E0F15');
      root.style.setProperty('--kuro-bg-elevated', '#171923');
      root.style.setProperty('--kuro-bg-input', '#07080B');
      root.style.setProperty('--kuro-border', '#20222D');
      root.style.setProperty('--kuro-border-subtle', '#2C2F3E');
      root.style.setProperty('--kuro-text-primary', '#FFFFFF');
      root.style.setProperty('--kuro-text-secondary', '#A6ACBE');
      root.style.setProperty('--kuro-text-muted', '#747A8F');
      root.style.setProperty('--kuro-accent', settings.accentColor || '#8B5CF6');
      root.style.setProperty('--kuro-accent-secondary', '#A78BFA');
      root.style.setProperty('--kuro-accent-subtle', `${settings.accentColor || '#8B5CF6'}33`);
    }
  }, [settings.theme, settings.accentColor, settings.useCustomColors, settings.customThemeColors]);

  const strings = useMemo(() => resolveStrings(settings.language), [settings.language]);

  const logDiagnostic = useCallback(
    (operation: string, message: string, severity: DiagnosticEvent['severity'] = 'info') => {
      setDiagnostics((prev) => [
        { id: `diag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, timestamp: Date.now(), severity, operation, message },
        ...prev.slice(0, 119)
      ]);
    },
    []
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const filteredMangas = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    const list = mangas.filter((m) => {
      if (libraryShelf === 'manga' && !isMangaFormat(m.format)) return false;
      if (libraryShelf === 'books' && !isBookFormat(m.format) && m.format !== 'pdf') return false;
      if (filters.selectedFormat !== 'all' && m.format !== filters.selectedFormat) return false;
      if (filters.selectedStatus !== 'all' && m.status !== filters.selectedStatus) return false;
      if (filters.selectedStorage !== 'all' && m.storageType !== filters.selectedStorage) return false;
      if (filters.selectedCollectionId && !m.collections.includes(filters.selectedCollectionId)) return false;
      if (filters.favoritesOnly && !m.isFavorite) return false;
      if (q) {
        const hay = `${m.title} ${m.author} ${m.genre} ${m.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = settings.sortOrder === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (settings.sortBy) {
        case 'title':
          return dir * a.title.localeCompare(b.title);
        case 'author':
          return dir * a.author.localeCompare(b.author);
        case 'dateAdded':
          return dir * (a.addedDate - b.addedDate);
        case 'progress': {
          const pa = a.pageCount ? a.currentPage / a.pageCount : 0;
          const pb = b.pageCount ? b.currentPage / b.pageCount : 0;
          return dir * (pa - pb);
        }
        case 'manual':
          return dir * ((a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        case 'lastRead':
        default:
          return dir * ((a.lastReadDate || a.addedDate) - (b.lastReadDate || b.addedDate));
      }
    });
  }, [mangas, libraryShelf, filters, settings.sortBy, settings.sortOrder]);

  const addMangas = useCallback((newItems: MangaItem[]) => {
    setMangas((prev) => [...newItems, ...prev]);
  }, []);

  const updateManga = useCallback((id: string, patch: Partial<MangaItem>) => {
    setMangas((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const deleteMangas = useCallback(async (ids: string[]) => {
    setMangas((prev) => prev.filter((m) => !ids.includes(m.id)));
    for (const id of ids) {
      await KuroBinaryDb.remove(id);
    }
  }, []);

  const resetAllData = useCallback(async () => {
    KuroStore.clearAll();
    await KuroBinaryDb.clearAll();
    setSettings(DEFAULT_APP_SETTINGS);
    setMangas([]);
    setSeries([]);
    setCollections(DEFAULT_COLLECTIONS_LIST);
    setBookmarks([]);
    setNotes([]);
    setVideos([]);
    setVideoFolders([]);
    setVaultFolders([]);
    setVaultItems([]);
    setVaultAuth(null);
    setVaultKey(null);
    setTasks([]);
    setDiagnostics([]);
    showToast('Todos los datos locales han sido restablecidos.', 'success');
  }, [showToast]);

  const clearFilters = useCallback(() => {
    setFilters({
      searchQuery: '',
      selectedFormat: 'all',
      selectedStatus: 'all',
      selectedCollectionId: null,
      selectedStorage: 'all',
      favoritesOnly: false
    });
  }, []);

  const setViewMode = useCallback(
    (mode: ViewMode) => updateSettings({ libraryViewMode: mode }),
    [updateSettings]
  );

  const setSortOption = useCallback(
    (sortBy: SortOption) => {
      if (settings.sortBy === sortBy) {
        updateSettings({ sortOrder: settings.sortOrder === 'asc' ? 'desc' : 'asc' });
      } else {
        updateSettings({ sortBy });
      }
    },
    [settings.sortBy, settings.sortOrder, updateSettings]
  );

  return {
    settings,
    updateSettings,
    strings,
    mangas,
    filteredMangas,
    addMangas,
    updateManga,
    deleteMangas,
    series,
    setSeries,
    collections,
    setCollections,
    bookmarks,
    setBookmarks,
    notes,
    setNotes,
    videos,
    setVideos,
    videoFolders,
    setVideoFolders,
    vaultFolders,
    setVaultFolders,
    vaultItems,
    setVaultItems,
    vaultAuth,
    setVaultAuth: (a: { saltB64: string; verifierB64: string } | null) => {
      KuroStore.saveVaultAuth(a);
      setVaultAuth(a);
    },
    vaultKey,
    setVaultKey,
    tasks,
    setTasks,
    diagnostics,
    logDiagnostic,
    activeTab,
    setActiveTab,
    libraryShelf,
    setLibraryShelf,
    filters,
    setFilters,
    clearFilters,
    setViewMode,
    setSortOption,
    toast,
    showToast,
    resetAllData
  };
}
