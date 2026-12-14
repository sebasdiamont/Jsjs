import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Headphones,
  List,
  Pause,
  Play,
  Sliders,
  Square,
  X
} from 'lucide-react';
import { MangaItem, ReaderSettings } from '../../types/kuro';
import { KuroBinaryDb, StoredBookContent, StoredPdfContent } from '../../services/storage';

interface BookReaderScreenProps {
  book: MangaItem;
  settings: ReaderSettings;
  onClose: () => void;
  onUpdateProgress: (chapterIndex: number) => void;
  onUpdateReaderSettings: (patch: Partial<ReaderSettings>) => void;
}

export const BookReaderScreen: React.FC<BookReaderScreenProps> = ({
  book,
  settings,
  onClose,
  onUpdateProgress,
  onUpdateReaderSettings
}) => {
  const [chapters, setChapters] = useState<Array<{ title: string; html: string; text: string }>>([]);
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [chapterIdx, setChapterIdx] = useState<number>(Math.max(0, (book.currentPage || 1) - 1));
  const [showToc, setShowToc] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    let localPdfUrl = '';
    (async () => {
      if (book.format === 'pdf') {
        const pdfRec = await KuroBinaryDb.get<StoredPdfContent>(book.id);
        if (pdfRec?.kind === 'pdf') {
          localPdfUrl = URL.createObjectURL(pdfRec.file);
          setPdfUrl(localPdfUrl);
        }
      } else {
        const rec = await KuroBinaryDb.get<StoredBookContent>(book.id);
        if (rec?.kind === 'book-chapters') {
          setChapters(rec.chapters);
        }
      }
    })();
    return () => {
      if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [book.id, book.format]);

  useEffect(() => {
    onUpdateProgress(chapterIdx + 1);
  }, [chapterIdx]);

  const currentChapter = chapters[chapterIdx] || null;

  const toggleTts = () => {
    if (!('speechSynthesis' in window) || !currentChapter) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(currentChapter.text.slice(0, 12000));
    utter.lang = book.language === 'en' ? 'en-US' : 'es-ES';
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const themeColors =
    settings.epubTheme === 'light'
      ? { bg: '#FFFFFF', text: '#111827' }
      : settings.epubTheme === 'sepia'
        ? { bg: '#F4ECD8', text: '#3B2F20' }
        : settings.epubTheme === 'dark'
          ? { bg: '#11131A', text: '#E5E7EB' }
          : { bg: '#000000', text: '#F3F4F6' };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ backgroundColor: themeColors.bg, color: themeColors.text }}
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between px-3 py-2.5 border-b border-black/15 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-black/10">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold truncate">{book.title}</h2>
            {currentChapter && (
              <p className="text-[11px] opacity-70 truncate">
                {currentChapter.title} ({chapterIdx + 1}/{chapters.length})
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {chapters.length > 0 && (
            <>
              <button
                onClick={toggleTts}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 ${
                  isSpeaking ? 'bg-violet-600 text-white' : 'hover:bg-black/10'
                }`}
                title="Audiolibro TTS"
              >
                {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Headphones className="w-4 h-4" />}
                <span className="hidden sm:inline">{isSpeaking ? 'Detener TTS' : 'Escuchar'}</span>
              </button>
              <button onClick={() => setShowToc((v) => !v)} className="p-2 rounded-xl hover:bg-black/10" title="Capítulos">
                <List className="w-4 h-4" />
              </button>
              <button onClick={() => setShowAppearance((v) => !v)} className="p-2 rounded-xl hover:bg-black/10" title="Tipografía">
                <Sliders className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Body */}
      {book.format === 'pdf' ? (
        <div className="flex-1 bg-zinc-900">
          {pdfUrl ? (
            <iframe src={pdfUrl} title={book.title} className="w-full h-full border-0" />
          ) : (
            <div className="h-full flex items-center justify-center text-white text-sm">Cargando PDF...</div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-8">
          {currentChapter ? (
            <article
              className="mx-auto prose prose-invert max-w-none space-y-4"
              style={{
                maxWidth: `${settings.epubMaxWidthDp}px`,
                fontSize: `${settings.epubFontSize}%`,
                lineHeight: settings.epubLineHeight,
                fontFamily: settings.epubFontFamily,
                textAlign: settings.epubTextAlign,
                color: themeColors.text
              }}
            >
              <h1 className="text-xl sm:text-2xl font-extrabold mb-4">{currentChapter.title}</h1>
              <div
                className="space-y-4 [&>p]:mb-3"
                dangerouslySetInnerHTML={{ __html: currentChapter.html }}
              />
            </article>
          ) : (
            <div className="h-full flex items-center justify-center text-sm opacity-70">
              Cargando capítulos del libro...
            </div>
          )}
        </div>
      )}

      {/* Footer Chapter Navigation */}
      {chapters.length > 1 && (
        <footer className="px-4 py-2.5 border-t border-black/15 flex items-center justify-between max-w-3xl mx-auto w-full">
          <button
            disabled={chapterIdx <= 0}
            onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
            className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-35"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>
          <span className="font-mono-kuro text-xs font-bold">
            Cap. {chapterIdx + 1} / {chapters.length}
          </span>
          <button
            disabled={chapterIdx >= chapters.length - 1}
            onClick={() => setChapterIdx((i) => Math.min(chapters.length - 1, i + 1))}
            className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-35"
          >
            Siguiente <ChevronRight className="w-4 h-4" />
          </button>
        </footer>
      )}

      {/* TOC Drawer */}
      {showToc && (
        <div className="fixed inset-y-0 right-0 z-30 w-72 bg-zinc-950 text-white border-l border-white/10 p-4 overflow-y-auto space-y-2 shadow-2xl">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-sm font-extrabold">Capítulos ({chapters.length})</span>
            <button onClick={() => setShowToc(false)} className="p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
          {chapters.map((ch, idx) => (
            <button
              key={idx}
              onClick={() => {
                setChapterIdx(idx);
                setShowToc(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold truncate ${
                idx === chapterIdx ? 'bg-violet-600 text-white' : 'hover:bg-white/10'
              }`}
            >
              {idx + 1}. {ch.title}
            </button>
          ))}
        </div>
      )}

      {/* Appearance Drawer */}
      {showAppearance && (
        <div className="fixed top-14 right-4 z-30 w-72 rounded-2xl bg-zinc-900 text-white border border-white/15 p-4 space-y-3 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold">Tipografía y Tema</span>
            <button onClick={() => setShowAppearance(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['light', 'sepia', 'dark', 'amoled'] as const).map((th) => (
              <button
                key={th}
                onClick={() => onUpdateReaderSettings({ epubTheme: th })}
                className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                  settings.epubTheme === th ? 'border-violet-400 bg-violet-600' : 'border-white/15'
                }`}
              >
                {th}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            <label className="text-[11px] flex justify-between">
              <span>Tamaño letra</span>
              <span>{settings.epubFontSize}%</span>
            </label>
            <input
              type="range"
              min={80}
              max={170}
              value={settings.epubFontSize}
              onChange={(e) => onUpdateReaderSettings({ epubFontSize: Number(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] flex justify-between">
              <span>Interlineado</span>
              <span>{settings.epubLineHeight.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={1.2}
              max={2.2}
              step={0.05}
              value={settings.epubLineHeight}
              onChange={(e) => onUpdateReaderSettings({ epubLineHeight: Number(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </div>
        </div>
      )}
    </div>
  );
};
