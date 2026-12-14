import React, { useRef, useState } from 'react';
import {
  BookOpen,
  CloudDownload,
  FileArchive,
  Heart,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import {
  Collection,
  MangaItem,
  ReadingDirection,
  ReadingStatus,
  getProgressPercent,
  isMangaFormat
} from '../../types/kuro';
import { buildFastCbzArchive, buildSimpleEpubBlob, generateCoverThumbnail } from '../../services/fileParser';
import { KuroBinaryDb } from '../../services/storage';

// 1. Import Local Files Modal
export const ImportModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onImportFiles: (files: FileList) => Promise<void>;
}> = ({ isOpen, onClose, onImportFiles }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl border p-6 space-y-4"
        style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">Importar a Kuro Library</h2>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".cbz,.zip,.epub,.pdf,.txt,.md,.html,.fb2,.rtf,image/*"
          className="hidden"
          onChange={async (e) => {
            if (e.target.files?.length) {
              setIsBusy(true);
              await onImportFiles(e.target.files);
              setIsBusy(false);
              onClose();
            }
          }}
        />

        <div
          onClick={() => !isBusy && inputRef.current?.click()}
          className="rounded-2xl border-2 border-dashed p-8 text-center space-y-3 cursor-pointer hover:border-violet-500/60 transition-colors"
          style={{ borderColor: 'var(--kuro-border-subtle)', backgroundColor: 'var(--kuro-bg-card)' }}
        >
          {isBusy ? (
            <Loader2 className="w-10 h-10 mx-auto animate-spin text-violet-400" />
          ) : (
            <FileArchive className="w-10 h-10 mx-auto text-violet-400" />
          )}
          <div>
            <p className="text-sm font-bold">
              {isBusy ? 'Procesando archivos...' : 'Pulsa para elegir archivos de tu dispositivo'}
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--kuro-text-secondary)' }}>
              Soporta CBZ, ZIP, EPUB, PDF, TXT, Markdown, HTML e imágenes (JPG, PNG, WebP)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// 2. Manga Details Modal
export const MangaDetailsModal: React.FC<{
  manga: MangaItem | null;
  collections: Collection[];
  onClose: () => void;
  onRead: (m: MangaItem) => void;
  onToggleFavorite: (m: MangaItem) => void;
  onEnhance: (m: MangaItem) => void;
  onEdit: (m: MangaItem) => void;
  onDelete: (m: MangaItem) => void;
}> = ({ manga, collections, onClose, onRead, onToggleFavorite, onEnhance, onEdit, onDelete }) => {
  if (!manga) return null;
  const pct = getProgressPercent(manga);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-xl rounded-3xl border overflow-hidden shadow-2xl"
        style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 flex flex-col sm:flex-row gap-4">
          <div className="w-32 aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-900 shrink-0 mx-auto sm:mx-0">
            {manga.coverPath ? (
              <img src={manga.coverPath} alt={manga.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-950/60 to-black">
                <BookOpen className="w-8 h-8 text-violet-400" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-extrabold leading-snug">{manga.title}</h2>
              <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
              {manga.author} · {manga.format.toUpperCase()} · {manga.pageCount} págs/caps · {pct}% leído
            </p>
            {manga.description && (
              <p className="text-xs leading-relaxed line-clamp-4" style={{ color: 'var(--kuro-text-secondary)' }}>
                {manga.description}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {manga.collections.map((cid) => {
                const col = collections.find((c) => c.id === cid);
                if (!col) return null;
                return (
                  <span
                    key={cid}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                    style={{ borderColor: col.color, color: col.color }}
                  >
                    {col.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div
          className="px-5 py-3.5 border-t flex flex-wrap items-center gap-2"
          style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-card)' }}
        >
          <button
            onClick={() => {
              onClose();
              onRead(manga);
            }}
            className="px-4 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Leer
          </button>
          {isMangaFormat(manga.format) && manga.format !== 'pdf' && (
            <button
              onClick={() => {
                onClose();
                onEnhance(manga);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
              style={{ borderColor: 'var(--kuro-border)' }}
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-400" /> Mejorar IA
            </button>
          )}
          <button
            onClick={() => onToggleFavorite(manga)}
            className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1"
            style={{ borderColor: 'var(--kuro-border)' }}
          >
            <Heart className={`w-3.5 h-3.5 ${manga.isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
            Favorito
          </button>
          <button
            onClick={() => {
              onClose();
              onEdit(manga);
            }}
            className="px-3 py-2 rounded-xl text-xs font-bold border"
            style={{ borderColor: 'var(--kuro-border)' }}
          >
            Editar
          </button>
          <button
            onClick={() => {
              onDelete(manga);
              onClose();
            }}
            className="ml-auto p-2 rounded-xl text-rose-400 hover:bg-rose-500/15"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// 3. Edit Metadata Modal
export const EditMetadataModal: React.FC<{
  manga: MangaItem | null;
  collections: Collection[];
  onClose: () => void;
  onSave: (id: string, patch: Partial<MangaItem>) => void;
}> = ({ manga, collections, onClose, onSave }) => {
  const [title, setTitle] = useState(manga?.title || '');
  const [author, setAuthor] = useState(manga?.author || '');
  const [status, setStatus] = useState<ReadingStatus>(manga?.status || 'reading');
  const [direction, setDirection] = useState<ReadingDirection>(manga?.readingDirection || 'webtoon');
  const [selectedCols, setSelectedCols] = useState<string[]>(manga?.collections || []);

  React.useEffect(() => {
    if (manga) {
      setTitle(manga.title);
      setAuthor(manga.author);
      setStatus(manga.status);
      setDirection(manga.readingDirection);
      setSelectedCols(manga.collections);
    }
  }, [manga]);

  if (!manga) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold">Editar metadatos</h3>
          <button onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título"
          className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
          style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
        />
        <input
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Autor"
          className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
          style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ReadingStatus)}
            className="px-3 py-2 rounded-xl border text-xs outline-none"
            style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
          >
            <option value="reading">Leyendo</option>
            <option value="completed">Completado</option>
            <option value="plan_to_read">Pendiente</option>
            <option value="on_hold">En pausa</option>
            <option value="dropped">Abandonado</option>
          </select>
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as ReadingDirection)}
            className="px-3 py-2 rounded-xl border text-xs outline-none"
            style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
          >
            <option value="webtoon">Cascada Webtoon</option>
            <option value="rtl">Manga RTL</option>
            <option value="ltr">Cómic LTR</option>
          </select>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-bold">Colecciones</p>
          <div className="flex flex-wrap gap-1.5">
            {collections.map((c) => {
              const active = selectedCols.includes(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() =>
                    setSelectedCols((prev) =>
                      prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                    )
                  }
                  className="px-2.5 py-1 rounded-full text-xs font-bold border"
                  style={{
                    backgroundColor: active ? 'var(--kuro-accent-subtle)' : 'transparent',
                    borderColor: active ? 'var(--kuro-accent)' : 'var(--kuro-border)'
                  }}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-2 rounded-xl text-xs font-bold">
            Cancelar
          </button>
          <button
            onClick={() => {
              onSave(manga.id, { title, author, status, readingDirection: direction, collections: selectedCols });
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-extrabold text-white"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};

// 4. Auto Manga / Novel Pipeline Modal
export const UrlPipelineModal: React.FC<{
  mode: 'manga' | 'novel' | null;
  onClose: () => void;
  onCreateMangaItem: (item: MangaItem) => void;
  onShowToast: (msg: string, kind?: 'info' | 'success' | 'error') => void;
}> = ({ mode, onClose, onCreateMangaItem, onShowToast }) => {
  const [url, setUrl] = useState('');
  const [titleOverride, setTitleOverride] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [status, setStatus] = useState('');

  if (!mode) return null;

  const handleRun = async () => {
    if (!url.trim()) return;
    setIsBusy(true);
    setStatus('Conectando con la página (AdGuard DNS activo)...');
    try {
      const res = await fetch('/api/web/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), mode, adGuardEnabled: true })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error extrayendo contenido');

      if (mode === 'manga') {
        const imgs: Array<{ url: string }> = data.images || [];
        if (imgs.length === 0) throw new Error('No se encontraron imágenes de manga en esa URL.');
        setStatus(`Descargando ${imgs.length} páginas a alta velocidad...`);
        const blobs: Blob[] = [];
        for (const im of imgs) {
          const r = await fetch(
            `/api/web/fetch-asset?url=${encodeURIComponent(im.url)}&referer=${encodeURIComponent(url.trim())}`
          );
          if (r.ok) {
            const b = await r.blob();
            if (b.size > 2000) blobs.push(b);
          }
        }
        if (blobs.length === 0) throw new Error('Las imágenes descargadas estaban vacías o bloqueadas.');
        const id = `auto_manga_${Date.now()}`;
        const title = titleOverride.trim() || data.title || 'Manga Web';
        const cover = await generateCoverThumbnail(blobs[0]);
        const cbz = await buildFastCbzArchive(blobs.map((blob) => ({ blob })));
        await KuroBinaryDb.put(id, { kind: 'manga-pages', pages: blobs });
        onCreateMangaItem({
          id,
          title,
          originalFilename: `${title.replace(/[^a-zA-Z0-9._-]/g, '_')}.cbz`,
          author: data.author || 'Web',
          description: `Descargado desde ${url.trim()}`,
          format: 'cbz',
          coverPath: cover,
          pageCount: blobs.length,
          currentPage: 1,
          scrollPosition: 0,
          lastReadDate: 0,
          addedDate: Date.now(),
          status: 'reading',
          collections: ['manga'],
          tags: ['URL', 'CBZ'],
          genre: 'Manga',
          readingDirection: 'webtoon',
          fileSize: cbz.byteLength,
          isFavorite: false,
          chapters: [{ id: `${id}_ch1`, mangaId: id, title, chapterNumber: 1, pageCount: blobs.length, currentPage: 1, isRead: false }],
          storageType: 'internal',
          isAvailable: true,
          language: 'es'
        });
        onShowToast(`"${title}" (${blobs.length} págs) descargado en biblioteca.`, 'success');
        onClose();
      } else {
        const paragraphs: string[] = data.paragraphs || [];
        if (paragraphs.length === 0) throw new Error('No se encontró texto de novela en esa URL.');
        const title = titleOverride.trim() || data.title || 'Novela Web';
        const author = data.author || 'Web';
        const epubBlob = await buildSimpleEpubBlob({
          title,
          author,
          chapters: [{ title, paragraphs }]
        });
        const id = `auto_novel_${Date.now()}`;
        await KuroBinaryDb.put(id, {
          kind: 'book-chapters',
          chapters: [{ title, html: paragraphs.map((p) => `<p>${p.replace(/</g, '&lt;')}</p>`).join(''), text: paragraphs.join('\n\n') }],
          rawFile: epubBlob
        });
        onCreateMangaItem({
          id,
          title,
          originalFilename: `${title.replace(/[^a-zA-Z0-9._-]/g, '_')}.epub`,
          author,
          description: `Novela descargada desde ${url.trim()}`,
          format: 'epub',
          coverPath: '',
          pageCount: 1,
          currentPage: 1,
          scrollPosition: 0,
          lastReadDate: 0,
          addedDate: Date.now(),
          status: 'reading',
          collections: [],
          tags: ['URL', 'EPUB'],
          genre: 'Novela',
          readingDirection: 'ltr',
          fileSize: epubBlob.size,
          isFavorite: false,
          chapters: [{ id: `${id}_ch1`, mangaId: id, title, chapterNumber: 1, pageCount: 1, currentPage: 1, isRead: false }],
          storageType: 'internal',
          isAvailable: true,
          language: 'es'
        });
        onShowToast(`Novela "${title}" convertida a EPUB en biblioteca.`, 'success');
        onClose();
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Error descargando URL');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <CloudDownload className="w-5 h-5 text-violet-400" />
            {mode === 'manga' ? 'Descargar Manga por URL' : 'Descargar Novela a EPUB'}
          </h3>
          <button onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://sitio.com/capitulo-1"
          className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
          style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
        />
        <input
          type="text"
          value={titleOverride}
          onChange={(e) => setTitleOverride(e.target.value)}
          placeholder="Título personalizado (opcional)"
          className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
          style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
        />

        {status && (
          <p className="text-xs px-3 py-2 rounded-xl bg-white/5" style={{ color: 'var(--kuro-text-secondary)' }}>
            {status}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold">
            Cancelar
          </button>
          <button
            disabled={isBusy || !url.trim()}
            onClick={handleRun}
            className="px-4 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Extraer y Guardar
          </button>
        </div>
      </div>
    </div>
  );
};

// 5. Onboarding Modal
export const OnboardingModal: React.FC<{
  isOpen: boolean;
  onComplete: () => void;
}> = ({ isOpen, onComplete }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="w-full max-w-lg rounded-3xl border p-6 space-y-5 shadow-2xl"
        style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
      >
        <div className="flex items-center gap-3">
          <img
            src="/assets/kuro_reader_icon_1796814985430.jpg"
            alt="Kuro"
            className="w-12 h-12 rounded-2xl object-cover border border-white/10"
          />
          <div>
            <h2 className="text-lg font-extrabold">Bienvenido a Kuro Library</h2>
            <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
              Tu lector offline de manga, novelas, vídeos, bóveda AES y mejora IA.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
          <div className="p-3 rounded-2xl border" style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}>
            <strong className="text-white block mb-0.5">1. Lectura sin distracciones</strong>
            Importa CBZ, ZIP, EPUB, PDF, TXT, HTML e imágenes locales. Lee en modo Cascada Webtoon, Manga RTL o Libro con TTS.
          </div>
          <div className="p-3 rounded-2xl border" style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}>
            <strong className="text-white block mb-0.5">2. Mejora de imágenes IA bajo control</strong>
            Sube 1 o varias imágenes, elige tu modelo y escala, pulsa "Mejorar imagen" debajo de la vista previa y descarga instantáneamente de una en una o en un solo archivo.
          </div>
          <div className="p-3 rounded-2xl border" style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}>
            <strong className="text-white block mb-0.5">3. Zona Web protegida por AdGuard</strong>
            Navegación con bloqueo DNS síncrono de AdGuard, filtro de +250 redes y escudo anti-popups activo por defecto.
          </div>
        </div>

        <button
          onClick={onComplete}
          className="w-full py-3 rounded-2xl text-sm font-extrabold text-white"
          style={{ backgroundColor: 'var(--kuro-accent)' }}
        >
          Empezar a usar Kuro Library
        </button>
      </div>
    </div>
  );
};
