export type NavTab =
  | 'HOME'
  | 'LIBRARY'
  | 'WEB'
  | 'DOWNLOADS'
  | 'VIDEOS'
  | 'PRIVATE'
  | 'SERIES'
  | 'COLLECTIONS'
  | 'HISTORY'
  | 'SETTINGS';

export type ReadingDirection = 'webtoon' | 'rtl' | 'ltr';

export type ReadingStatus =
  | 'reading'
  | 'completed'
  | 'plan_to_read'
  | 'on_hold'
  | 'dropped';

export type SupportedFormat =
  | 'cbz'
  | 'cbr'
  | 'zip'
  | 'pdf'
  | 'epub'
  | 'docx'
  | 'doc'
  | 'html'
  | 'txt'
  | 'md'
  | 'rtf'
  | 'odt'
  | 'fb2'
  | 'folder'
  | 'image'
  | 'other';

export type ViewMode = 'grid-large' | 'grid-compact' | 'list';

export type SortOption =
  | 'lastRead'
  | 'title'
  | 'dateAdded'
  | 'progress'
  | 'author'
  | 'manual';

export type ScaleMode =
  | 'fit-width'
  | 'fit-height'
  | 'fit-screen'
  | 'original'
  | 'large-screen';

export type StorageType = 'internal' | 'reference';

export type AppThemeMode = 'amoled' | 'dark' | 'light' | 'system';

export type ReaderBackgroundColor = 'black' | 'charcoal' | 'sepia' | 'white';

export type SwipeSensitivity = 'low' | 'normal' | 'high';

export interface MangaChapter {
  id: string;
  mangaId: string;
  title: string;
  chapterNumber: number;
  pageCount: number;
  currentPage: number;
  isRead: boolean;
  startPage?: number;
  endPage?: number;
}

export interface MangaItem {
  id: string;
  title: string;
  originalFilename: string;
  author: string;
  description: string;
  format: SupportedFormat;
  coverPath: string;
  pageCount: number;
  currentPage: number;
  scrollPosition: number;
  lastReadDate: number;
  addedDate: number;
  status: ReadingStatus;
  collections: string[];
  tags: string[];
  genre: string;
  readingDirection: ReadingDirection;
  fileSize: number;
  isFavorite: boolean;
  chapters: MangaChapter[];
  rating?: number;
  seriesId?: string | null;
  volumeNumber?: number | null;
  volumeLabel?: string | null;
  orderIndex?: number | null;
  storageType: StorageType;
  isAvailable: boolean;
  language: string;
}

export interface Series {
  id: string;
  title: string;
  description: string;
  author: string;
  genre: string;
  coverPath?: string | null;
  tomeIds: string[];
  sortBy: 'manual' | 'number' | 'title';
  createdAt: number;
  updatedAt: number;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  color: string;
  iconName: string;
  isPinned: boolean;
  createdAt: number;
}

export interface Bookmark {
  id: string;
  mangaId: string;
  chapterId?: string | null;
  pageNumber: number;
  note?: string | null;
  createdAt: number;
}

export interface BookNote {
  id: string;
  mangaId: string;
  chapterIndex: number;
  chapterTitle: string;
  excerpt: string;
  note: string;
  createdAt: number;
}

export interface CustomThemeColors {
  primary: string;
  secondary: string;
  background: string;
  cards: string;
  elevated: string;
  textPrimary: string;
  textSecondary: string;
  borders: string;
}

export interface WebBookmark {
  id: string;
  title: string;
  url: string;
  folder: string;
}

export interface WebHistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface SavedWebPage {
  id: string;
  title: string;
  url: string;
  category: string;
  notes: string;
  savedAt: number;
}

export interface WebTabState {
  id: string;
  title: string;
  url: string | null;
  scrollY: number;
  isTranslated: boolean;
}

export interface ReaderSettings {
  readingDirection: ReadingDirection;
  scaleMode: ScaleMode;
  backgroundColor: ReaderBackgroundColor;
  brightness: number;
  invertColors: boolean;
  showPageCounter: boolean;
  doubleTapZoom: boolean;
  isDoubleSpread: boolean;
  swipeSensitivity: SwipeSensitivity;
  autoHideControls: boolean;
  mangaPageGapDp: number;
  mangaRotationDeg: number;
  autoPageAdvanceEnabled: boolean;
  autoPageAdvanceSeconds: number;
  cascadeAutoScrollEnabled: boolean;
  cascadeAutoScrollSpeed: number;
  epubFontSize: number;
  epubFontWeight: number;
  epubLineHeight: number;
  epubParagraphSpacing: number;
  epubMarginDp: number;
  epubTextAlign: 'left' | 'justify';
  epubMaxWidthDp: number;
  epubFontFamily: string;
  epubTheme: 'light' | 'dark' | 'amoled' | 'sepia';
  activeBookProfileId: string;
  activeMangaProfileId: string;
}

export interface VideoFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface VideoItem {
  id: string;
  title: string;
  originalFilename: string;
  folderId: string | null;
  storageMode: 'internal' | 'reference';
  thumbnailPath?: string;
  durationMs: number;
  fileSize: number;
  lastPositionMs: number;
  addedAt: number;
  lastPlayedAt: number;
  sourceUrl?: string;
}

export type PrivateContentType = 'video' | 'manga' | 'book' | 'document' | 'image';

export interface PrivateVaultFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface PrivateVaultItemMeta {
  id: string;
  title: string;
  originalFilename: string;
  mimeType: string;
  contentType: PrivateContentType;
  formatExt: string;
  folderId: string | null;
  originalSizeBytes: number;
  pageCount: number;
  addedAt: number;
}

export type BackgroundTaskStatus = 'queued' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';

export interface BackgroundTaskItem {
  id: string;
  title: string;
  type: 'manga' | 'novel' | 'video' | 'translate' | 'enhance';
  sourceUrl?: string;
  status: BackgroundTaskStatus;
  progressDone: number;
  progressTotal: number;
  statusText: string;
  createdMangaId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface DiagnosticEvent {
  id: string;
  timestamp: number;
  severity: 'info' | 'warning' | 'error';
  operation: string;
  message: string;
}

export interface AppSettings {
  theme: AppThemeMode;
  accentColor: string;
  defaultReadingDirection: ReadingDirection;
  autoSaveProgress: boolean;
  libraryViewMode: ViewMode;
  sortBy: SortOption;
  sortOrder: 'asc' | 'desc';
  language: 'system' | 'es' | 'en';
  readerSettings: ReaderSettings;
  customThemeColors: CustomThemeColors;
  useCustomColors: boolean;
  adGuardDnsEnabled: boolean;
  adGuardBlockPopups: boolean;
  adGuardStrictMode: boolean;
  webSearchEngine: 'duckduckgo' | 'google';
  webBookmarks: WebBookmark[];
  webHistory: WebHistoryItem[];
  savedWebPages: SavedWebPage[];
  savedWebTabs: WebTabState[];
  activeWebTabId: string;
  ttsSpeechRate: number;
  ttsPitch: number;
  ttsVoiceName: string;
  privateVaultAutoLockSeconds: number;
  aiMaxRamMb: number;
  onboardingCompleted: boolean;
}

export interface PresetPalette {
  id: string;
  name: string;
  desc: string;
  colors: CustomThemeColors;
}

export type AiOutputScaleFactor = 2 | 4;
export type AiTileQualityModeId = 'conservative' | 'balanced' | 'high';

export interface LocalAiModelSpec {
  id: string;
  displayName: string;
  shortBadge: string;
  architecture: string;
  recommendedFor: string;
  preset: 'manga_lineart' | 'webtoon_color' | 'photo_detail';
  approximateSizeMb: string;
  description: string;
}

export const AI_MODEL_CATALOG: LocalAiModelSpec[] = [
  {
    id: 'realesr_animevideo_v3_x4',
    displayName: 'RealESR AnimeVideo v3 (4×)',
    shortBadge: 'Ligero · Rápido',
    architecture: 'SRVGGNetCompact · ONNX Local',
    recommendedFor: 'Manga, lineart y páginas escaneadas',
    preset: 'manga_lineart',
    approximateSizeMb: '2.4 MB',
    description:
      'Red neuronal compacta de superresolución local. Limpia ruido JPEG, reconstruye trazos de tinta y duplica o cuadruplica resolución.'
  },
  {
    id: 'upscayl_lite_4x',
    displayName: 'Upscayl Lite 4× (Art & Webtoon)',
    shortBadge: 'Color y Fotos',
    architecture: 'Compact ESRGAN · ONNX Local',
    recommendedFor: 'Webtoons a color, portadas y fotografías',
    preset: 'webtoon_color',
    approximateSizeMb: '4.6 MB',
    description:
      'Modelo entrenado para ilustración digital a color, webtoons y fotografía con reconstrucción equilibrada de texturas.'
  },
  {
    id: 'realesrgan_anime_4b',
    displayName: 'RealESRGAN Anime 4B (4×)',
    shortBadge: 'Equilibrado',
    architecture: 'RRDBNet 4-Block · ONNX Local',
    recommendedFor: 'Manga B/N e ilustración de alto detalle',
    preset: 'manga_lineart',
    approximateSizeMb: '4.9 MB',
    description:
      'Red residual RRDB de 4 bloques orientada a recuperación de tramas, bordes finos y eliminación de artefactos.'
  },
  {
    id: 'realesrgan_anime_6b',
    displayName: 'RealESRGAN x4plus Anime 6B',
    shortBadge: 'Máximo detalle',
    architecture: 'RRDBNet 6-Block · ONNX Local',
    recommendedFor: 'Reconstrucción profunda y portadas HD',
    preset: 'photo_detail',
    approximateSizeMb: '17.1 MB',
    description:
      'Arquitectura RRDB completa de 6 bloques para máxima fidelidad en manga, ilustración y fotos de detalle.'
  }
];

export const DEFAULT_WEB_BOOKMARKS: WebBookmark[] = [
  { id: 'bm_mangadex', title: 'MangaDex', url: 'https://mangadex.org', folder: 'Manga' },
  { id: 'bm_webtoon', title: 'WEBTOON', url: 'https://www.webtoons.com', folder: 'Manga' },
  { id: 'bm_mangaplus', title: 'MANGA Plus', url: 'https://mangaplus.shueisha.co.jp', folder: 'Manga' },
  { id: 'bm_ao3', title: 'AO3 (Novelas)', url: 'https://archiveofourown.org', folder: 'Novelas' },
  { id: 'bm_wattpad', title: 'Wattpad', url: 'https://www.wattpad.com', folder: 'Novelas' },
  { id: 'bm_webnovel', title: 'Webnovel', url: 'https://www.webnovel.com', folder: 'Novelas' },
  { id: 'bm_archive', title: 'Internet Archive', url: 'https://archive.org/details/comics', folder: 'Archivo' },
  { id: 'bm_ddg', title: 'DuckDuckGo', url: 'https://duckduckgo.com', folder: 'Buscadores' },
  { id: 'bm_google', title: 'Google', url: 'https://www.google.com', folder: 'Buscadores' }
];

export const DEFAULT_COLLECTIONS_LIST: Collection[] = [
  {
    id: 'manga',
    name: 'Manga',
    description: 'Lecturas japonesas tradicionales',
    color: '#8B5CF6',
    iconName: 'BookOpen',
    isPinned: true,
    createdAt: 1700000000000
  },
  {
    id: 'manhwa',
    name: 'Manhwa / Webtoons',
    description: 'Cómics a color coreanos',
    color: '#EC4899',
    iconName: 'Flame',
    isPinned: true,
    createdAt: 1700000000001
  },
  {
    id: 'comics',
    name: 'Cómics Occidentales',
    description: 'Historietas americanas y europeas',
    color: '#3B82F6',
    iconName: 'Sparkles',
    isPinned: true,
    createdAt: 1700000000002
  },
  {
    id: 'favorites',
    name: 'Favoritos',
    description: 'Mis obras preferidas',
    color: '#F59E0B',
    iconName: 'Heart',
    isPinned: true,
    createdAt: 1700000000003
  },
  {
    id: 'reading',
    name: 'Leyendo Actualmente',
    description: 'En progreso de lectura',
    color: '#10B981',
    iconName: 'BookmarkCheck',
    isPinned: false,
    createdAt: 1700000000004
  },
  {
    id: 'completed',
    name: 'Completados',
    description: 'Mangas y tomos terminados',
    color: '#6366F1',
    iconName: 'CheckCircle2',
    isPinned: false,
    createdAt: 1700000000005
  }
];

export const PRESET_PALETTES: PresetPalette[] = [
  {
    id: 'kuro',
    name: 'Kuro Púrpura',
    desc: 'Oscuro con acentos violeta neón',
    colors: {
      primary: '#8B5CF6',
      secondary: '#A78BFA',
      background: '#0F1013',
      cards: '#18191E',
      elevated: '#222329',
      textPrimary: '#F4F4F5',
      textSecondary: '#A1A1AA',
      borders: '#27272A'
    }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neón',
    desc: 'Cian eléctrico y esmeralda',
    colors: {
      primary: '#06B6D4',
      secondary: '#10B981',
      background: '#090D16',
      cards: '#111827',
      elevated: '#1F2937',
      textPrimary: '#F9FAFB',
      textSecondary: '#9CA3AF',
      borders: '#1E293B'
    }
  },
  {
    id: 'samurai',
    name: 'Carmesí Samurai',
    desc: 'Rojo carmín imperial japonés',
    colors: {
      primary: '#E11D48',
      secondary: '#F43F5E',
      background: '#120B0E',
      cards: '#1C1015',
      elevated: '#281720',
      textPrimary: '#FFF1F2',
      textSecondary: '#FDA4AF',
      borders: '#381C25'
    }
  },
  {
    id: 'sapphire',
    name: 'Zafiro Océano',
    desc: 'Azul cobalto y cielo nocturno',
    colors: {
      primary: '#3B82F6',
      secondary: '#60A5FA',
      background: '#080D1A',
      cards: '#0F172A',
      elevated: '#1E293B',
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      borders: '#1E293B'
    }
  },
  {
    id: 'amber',
    name: 'Ámbar Retro',
    desc: 'Dorado cálido y sepia oscuro',
    colors: {
      primary: '#F59E0B',
      secondary: '#FBBF24',
      background: '#14120E',
      cards: '#1C1914',
      elevated: '#28241D',
      textPrimary: '#FEF3C7',
      textSecondary: '#D97706',
      borders: '#383023'
    }
  },
  {
    id: 'mono',
    name: 'Monocromo',
    desc: 'Blanco puro sobre negro',
    colors: {
      primary: '#E5E5E5',
      secondary: '#A3A3A3',
      background: '#000000',
      cards: '#0F0F0F',
      elevated: '#1A1A1A',
      textPrimary: '#FFFFFF',
      textSecondary: '#A3A3A3',
      borders: '#262626'
    }
  },
  {
    id: 'solar',
    name: 'Solar Claro',
    desc: 'Papel blanco con violeta',
    colors: {
      primary: '#7C3AED',
      secondary: '#6D28D9',
      background: '#F8FAFC',
      cards: '#FFFFFF',
      elevated: '#F1F5F9',
      textPrimary: '#0F172A',
      textSecondary: '#334155',
      borders: '#E2E8F0'
    }
  }
];

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  readingDirection: 'webtoon',
  scaleMode: 'fit-width',
  backgroundColor: 'black',
  brightness: 100,
  invertColors: false,
  showPageCounter: true,
  doubleTapZoom: true,
  isDoubleSpread: false,
  swipeSensitivity: 'normal',
  autoHideControls: true,
  mangaPageGapDp: 0,
  mangaRotationDeg: 0,
  autoPageAdvanceEnabled: false,
  autoPageAdvanceSeconds: 8,
  cascadeAutoScrollEnabled: false,
  cascadeAutoScrollSpeed: 1.0,
  epubFontSize: 105,
  epubFontWeight: 400,
  epubLineHeight: 1.65,
  epubParagraphSpacing: 0.85,
  epubMarginDp: 20,
  epubTextAlign: 'left',
  epubMaxWidthDp: 720,
  epubFontFamily: 'Georgia, serif',
  epubTheme: 'sepia',
  activeBookProfileId: 'book_comodo',
  activeMangaProfileId: 'manga_comodo'
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'amoled',
  accentColor: '#8B5CF6',
  defaultReadingDirection: 'webtoon',
  autoSaveProgress: true,
  libraryViewMode: 'grid-large',
  sortBy: 'lastRead',
  sortOrder: 'desc',
  language: 'es',
  readerSettings: DEFAULT_READER_SETTINGS,
  customThemeColors: PRESET_PALETTES[0].colors,
  useCustomColors: false,
  adGuardDnsEnabled: true,
  adGuardBlockPopups: true,
  adGuardStrictMode: true,
  webSearchEngine: 'duckduckgo',
  webBookmarks: DEFAULT_WEB_BOOKMARKS,
  webHistory: [],
  savedWebPages: [],
  savedWebTabs: [{ id: 'tab_main', title: 'Inicio', url: null, scrollY: 0, isTranslated: false }],
  activeWebTabId: 'tab_main',
  ttsSpeechRate: 1.0,
  ttsPitch: 1.0,
  ttsVoiceName: '',
  privateVaultAutoLockSeconds: 180,
  aiMaxRamMb: 0,
  onboardingCompleted: false
};

export function isBookFormat(fmt: SupportedFormat): boolean {
  return ['epub', 'docx', 'doc', 'html', 'txt', 'md', 'rtf', 'odt', 'fb2'].includes(fmt);
}

export function isTextOrPdfBook(fmt: SupportedFormat): boolean {
  return isBookFormat(fmt) || fmt === 'pdf';
}

export function isMangaFormat(fmt: SupportedFormat): boolean {
  return ['cbz', 'cbr', 'zip', 'pdf', 'folder', 'image'].includes(fmt);
}

export function getProgressPercent(item: MangaItem): number {
  if (!item.pageCount || item.pageCount <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((item.currentPage / item.pageCount) * 100)));
}
