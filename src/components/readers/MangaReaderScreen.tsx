import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark as BookmarkIcon,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  X
} from 'lucide-react';
import {
  Bookmark,
  MangaItem,
  ReaderBackgroundColor,
  ReaderSettings,
  ReadingDirection,
  ScaleMode
} from '../../types/kuro';
import { KuroBinaryDb, StoredMangaContent } from '../../services/storage';

interface MangaReaderScreenProps {
  manga: MangaItem;
  settings: ReaderSettings;
  bookmarks: Bookmark[];
  onClose: () => void;
  onUpdateProgress: (page: number, direction?: ReadingDirection) => void;
  onUpdateReaderSettings: (patch: Partial<ReaderSettings>) => void;
  onToggleBookmark: (page: number) => void;
  onOpenEnhancer: (m: MangaItem) => void;
}

export const MangaReaderScreen: React.FC<MangaReaderScreenProps> = ({
  manga,
  settings,
  bookmarks,
  onClose,
  onUpdateProgress,
  onUpdateReaderSettings,
  onToggleBookmark,
  onOpenEnhancer
}) => {
  const [pageUrls, setPageUrls] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(Math.max(1, manga.currentPage || 1));
  const [direction, setDirection] = useState<ReadingDirection>(
    manga.readingDirection || settings.readingDirection || 'webtoon'
  );
  const [showHud, setShowHud] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const webtoonContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let urls: string[] = [];
    let cancelled = false;
    (async () => {
      const stored = await KuroBinaryDb.get<StoredMangaContent>(manga.id);
      if (cancelled || !stored || stored.kind !== 'manga-pages') return;
      urls = stored.pages.map((b) => URL.createObjectURL(b));
      setPageUrls(urls);
    })();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [manga.id]);

  // Persist page progress
  useEffect(() => {
    onUpdateProgress(currentPage, direction);
  }, [currentPage, direction]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (direction === 'webtoon') return;
      if (e.key === 'ArrowRight') {
        direction === 'rtl' ? goPrev() : goNext();
      } else if (e.key === 'ArrowLeft') {
        direction === 'rtl' ? goNext() : goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPage, pageUrls.length, direction]);

  const totalPages = Math.max(1, pageUrls.length || manga.pageCount || 1);
  const goNext = () => setCurrentPage((p) => Math.min(totalPages, p + 1));
  const goPrev = () => setCurrentPage((p) => Math.max(1, p - 1));

  const bgColorHex = useMemo(() => {
    switch (settings.backgroundColor) {
      case 'white':
        return '#F8FAFC';
      case 'sepia':
        return '#F4ECD8';
      case 'charcoal':
        return '#16181F';
      case 'black':
      default:
        return '#000000';
    }
  }, [settings.backgroundColor]);

  const isBookmarked = bookmarks.some((b) => b.mangaId === manga.id && b.pageNumber === currentPage);

  const imgStyle: React.CSSProperties = {
    filter: `brightness(${settings.brightness}%) ${settings.invertColors ? 'invert(1)' : ''}`,
    transform: settings.mangaRotationDeg ? `rotate(${settings.mangaRotationDeg}deg)` : undefined
  };

  const scaleClass =
    settings.scaleMode === 'fit-height'
      ? 'h-full w-auto object-contain mx-auto'
      : settings.scaleMode === 'original'
        ? 'max-w-none mx-auto'
        : 'w-full max-w-3xl mx-auto h-auto object-contain';

  return (
    <div className="fixed inset-0 z-50 flex flex-col select-none" style={{ backgroundColor: bgColorHex }}>
      {/* Top Overlay HUD */}
      {showHud && (
        <header className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-3 py-2.5 bg-black/80 backdrop-blur-md border-b border-white/10 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-bold truncate">{manga.title}</h2>
              <p className="font-mono-kuro text-[11px] text-zinc-400">
                Página {currentPage} / {totalPages} · {direction.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onOpenEnhancer(manga)}
              className="p-2 rounded-xl hover:bg-white/10 text-violet-300"
              title="Mejorar con IA"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button
              onClick={() => onToggleBookmark(currentPage)}
              className="p-2 rounded-xl hover:bg-white/10"
              title="Marcador"
            >
              <BookmarkIcon className={`w-4 h-4 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
            <button
              onClick={() => setShowSettings((v) => !v)}
              className="p-2 rounded-xl hover:bg-white/10"
              title="Ajustes del lector"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Main Reading Viewport */}
      {pageUrls.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-white text-sm">
          Cargando páginas...
        </div>
      ) : direction === 'webtoon' ? (
        <div
          ref={webtoonContainerRef}
          onClick={() => setShowHud((v) => !v)}
          onScroll={(e) => {
            const el = e.currentTarget;
            const ratio = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
            const approxPage = Math.min(totalPages, Math.max(1, Math.round(ratio * (totalPages - 1)) + 1));
            if (approxPage !== currentPage) setCurrentPage(approxPage);
          }}
          className="flex-1 overflow-y-auto px-0 sm:px-4"
        >
          <div className="flex flex-col items-center py-14" style={{ gap: `${settings.mangaPageGapDp}px` }}>
            {pageUrls.map((url, idx) => (
              <img key={idx} src={url} alt={`Página ${idx + 1}`} className={scaleClass} style={imgStyle} />
            ))}
          </div>
        </div>
      ) : (
        <div
          className="flex-1 flex items-center justify-center overflow-auto relative px-2 py-14"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / rect.width;
            if (relX < 0.25) direction === 'rtl' ? goNext() : goPrev();
            else if (relX > 0.75) direction === 'rtl' ? goPrev() : goNext();
            else setShowHud((v) => !v);
          }}
        >
          <img
            src={pageUrls[Math.min(pageUrls.length - 1, currentPage - 1)]}
            alt={`Página ${currentPage}`}
            className={settings.scaleMode === 'fit-height' ? 'max-h-full w-auto object-contain' : 'max-w-full max-h-full object-contain'}
            style={imgStyle}
          />
        </div>
      )}

      {/* Bottom Scrubber HUD */}
      {showHud && (
        <footer className="absolute bottom-0 inset-x-0 z-20 px-4 py-3 bg-black/80 backdrop-blur-md border-t border-white/10 text-white">
          <div className="max-w-2xl mx-auto flex items-center gap-3">
            <button onClick={direction === 'rtl' ? goNext : goPrev} className="p-1.5 rounded-lg hover:bg-white/10">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <input
              type="range"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => setCurrentPage(Number(e.target.value))}
              className="flex-1 accent-violet-500"
            />
            <span className="font-mono-kuro text-xs font-bold w-16 text-center">
              {currentPage}/{totalPages}
            </span>
            <button onClick={direction === 'rtl' ? goPrev : goNext} className="p-1.5 rounded-lg hover:bg-white/10">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </footer>
      )}

      {/* Reader Settings Sheet */}
      {showSettings && (
        <div
          className="absolute right-3 top-14 z-30 w-72 rounded-2xl border p-4 space-y-3.5 text-white shadow-2xl"
          style={{ backgroundColor: '#12141C', borderColor: '#2C2F3E' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-violet-400" /> Ajustes de Lectura
            </span>
            <button onClick={() => setShowSettings(false)} className="p-1 rounded hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-zinc-400 font-semibold">Modo de lectura</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'webtoon', label: 'Cascada' },
                  { id: 'rtl', label: 'Manga RTL' },
                  { id: 'ltr', label: 'Cómic LTR' }
                ] as Array<{ id: ReadingDirection; label: string }>
              ).map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDirection(d.id)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                    direction === d.id ? 'bg-violet-600 border-violet-500' : 'bg-white/5 border-white/10'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-zinc-400 font-semibold">Escala</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'fit-width', label: 'Ancho' },
                  { id: 'fit-height', label: 'Alto' },
                  { id: 'original', label: 'Original' }
                ] as Array<{ id: ScaleMode; label: string }>
              ).map((s) => (
                <button
                  key={s.id}
                  onClick={() => onUpdateReaderSettings({ scaleMode: s.id })}
                  className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                    settings.scaleMode === s.id ? 'bg-violet-600 border-violet-500' : 'bg-white/5 border-white/10'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-zinc-400 font-semibold flex items-center justify-between">
              <span className="flex items-center gap-1"><Sun className="w-3 h-3" /> Brillo</span>
              <span>{settings.brightness}%</span>
            </label>
            <input
              type="range"
              min={40}
              max={130}
              value={settings.brightness}
              onChange={(e) => onUpdateReaderSettings({ brightness: Number(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Fondo del lector</span>
            <div className="flex gap-1.5">
              {(['black', 'charcoal', 'sepia', 'white'] as ReaderBackgroundColor[]).map((bg) => (
                <button
                  key={bg}
                  onClick={() => onUpdateReaderSettings({ backgroundColor: bg })}
                  className={`w-6 h-6 rounded-full border-2 ${
                    settings.backgroundColor === bg ? 'border-violet-400 scale-110' : 'border-white/20'
                  }`}
                  style={{
                    backgroundColor:
                      bg === 'black' ? '#000' : bg === 'charcoal' ? '#16181F' : bg === 'sepia' ? '#F4ECD8' : '#FFF'
                  }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() =>
                onUpdateReaderSettings({ mangaRotationDeg: (settings.mangaRotationDeg + 90) % 360 })
              }
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-bold flex items-center gap-1"
            >
              <RotateCw className="w-3.5 h-3.5" /> Rotar ({settings.mangaRotationDeg}°)
            </button>
            <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={settings.invertColors}
                onChange={(e) => onUpdateReaderSettings({ invertColors: e.target.checked })}
                className="accent-violet-500"
              />
              Invertir
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
