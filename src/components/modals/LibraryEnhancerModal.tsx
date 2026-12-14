import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FileImage,
  FolderArchive,
  Layers,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
  Zap
} from 'lucide-react';
import {
  AI_MODEL_CATALOG,
  AiOutputScaleFactor,
  AiTileQualityModeId,
  LocalAiModelSpec,
  MangaItem,
  isMangaFormat
} from '../../types/kuro';
import {
  EnhancedImageResult,
  EnhancerSourceImage,
  enhanceSingleImage,
  exportEnhancedAsSingleArchive,
  exportEnhancedIndividually,
  inspectImageBlob
} from '../../services/imageEnhancer';
import { KuroBinaryDb, StoredMangaContent } from '../../services/storage';
import { buildFastCbzArchive, generateCoverThumbnail } from '../../services/fileParser';

interface LibraryEnhancerModalProps {
  isOpen: boolean;
  onClose: () => void;
  mangas: MangaItem[];
  initialManga?: MangaItem | null;
  onSaveEnhancedMangaToLibrary: (item: MangaItem) => void;
  onLogDiagnostic?: (op: string, msg: string) => void;
}

export const LibraryEnhancerModal: React.FC<LibraryEnhancerModalProps> = ({
  isOpen,
  onClose,
  mangas,
  initialManga,
  onSaveEnhancedMangaToLibrary,
  onLogDiagnostic
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mangaCandidates = useMemo(
    () => mangas.filter((m) => isMangaFormat(m.format) && m.format !== 'pdf'),
    [mangas]
  );

  const [selectedLibraryMangaId, setSelectedLibraryMangaId] = useState<string>('');
  const [sources, setSources] = useState<EnhancerSourceImage[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  // Explicit mode/model selections (NO auto-trigger on change)
  const [selectedModel, setSelectedModel] = useState<LocalAiModelSpec>(AI_MODEL_CATALOG[0]);
  const [outputScale, setOutputScale] = useState<AiOutputScaleFactor>(2);
  const [tileMode, setTileMode] = useState<AiTileQualityModeId>('balanced');
  const [exportFormat, setExportFormat] = useState<'webp' | 'png' | 'jpeg'>('webp');

  // Results keyed by source.id — populated ONLY when user explicitly clicks "Mejorar imagen" / "Mejorar todas"
  const [resultsById, setResultsById] = useState<Record<string, EnhancedImageResult>>({});
  const [viewMode, setViewMode] = useState<'split' | 'after' | 'before'>('split');
  const [splitPercent, setSplitPercent] = useState<number>(50);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processProgress, setProcessProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [archiveFormat, setArchiveFormat] = useState<'cbz' | 'zip'>('cbz');
  const [isExporting, setIsExporting] = useState(false);

  // Load initialManga if opened from a specific card
  useEffect(() => {
    if (!isOpen) return;
    if (initialManga && initialManga.id !== selectedLibraryMangaId) {
      loadFromLibraryManga(initialManga);
    }
  }, [isOpen, initialManga]);

  // Clean up object URLs on unmount/close
  useEffect(() => {
    if (!isOpen) {
      setStatusMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeSource = sources[activeIndex] || null;
  const activeResult = activeSource ? resultsById[activeSource.id] || null : null;
  const enhancedList = sources.map((s) => resultsById[s.id]).filter(Boolean);

  async function loadFromLibraryManga(manga: MangaItem) {
    setSelectedLibraryMangaId(manga.id);
    setResultsById({});
    setActiveIndex(0);
    setStatusMessage(null);

    const stored = await KuroBinaryDb.get<StoredMangaContent>(manga.id);
    if (!stored || stored.kind !== 'manga-pages' || stored.pages.length === 0) {
      setSources([]);
      setStatusMessage('Este título no tiene páginas de imagen almacenadas en caché local.');
      return;
    }

    const inspected: EnhancerSourceImage[] = [];
    for (let i = 0; i < stored.pages.length; i++) {
      const blob = stored.pages[i];
      const item = await inspectImageBlob(
        `${manga.id}_p${i + 1}`,
        `${manga.title}_p${String(i + 1).padStart(3, '0')}.webp`,
        blob
      );
      inspected.push(item);
    }
    setSources(inspected);
    setStatusMessage(
      `${inspected.length} página(s) cargadas. Elige el modo y pulsa "Mejorar imagen" cuando estés listo.`
    );
  }

  async function handleAddDeviceFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setSelectedLibraryMangaId('');
    const newItems: EnhancerSourceImage[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (!f.type.startsWith('image/') && !/\.(jpe?g|png|webp|bmp|gif|avif)$/i.test(f.name)) continue;
      const item = await inspectImageBlob(
        `dev_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        f.name,
        f
      );
      newItems.push(item);
    }
    if (newItems.length > 0) {
      setSources((prev) => {
        const merged = [...prev, ...newItems];
        if (prev.length === 0) setActiveIndex(0);
        return merged;
      });
      setStatusMessage(
        `${newItems.length} imagen(es) añadidas. Selecciona modelo y escala, luego pulsa "Mejorar imagen".`
      );
    }
  }

  function handleRemoveSource(id: string) {
    setSources((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeIndex >= next.length) {
        setActiveIndex(Math.max(0, next.length - 1));
      }
      return next;
    });
    setResultsById((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }

  function handleClearAllSources() {
    setSources([]);
    setResultsById({});
    setSelectedLibraryMangaId('');
    setActiveIndex(0);
    setStatusMessage(null);
  }

  // Explicit user-triggered enhancement ONLY (never automatic)
  async function handleEnhanceActiveOnly() {
    if (!activeSource || isProcessing) return;
    setIsProcessing(true);
    setProcessProgress({ done: 0, total: 1 });
    setStatusMessage(`Mejorando "${activeSource.name}" con ${selectedModel.displayName}...`);
    try {
      const res = await enhanceSingleImage({
        source: activeSource,
        model: selectedModel,
        scale: outputScale,
        tileMode,
        exportFormat
      });
      setResultsById((prev) => ({ ...prev, [activeSource.id]: res }));
      setProcessProgress({ done: 1, total: 1 });
      setStatusMessage(
        `Imagen mejorada en ${res.durationMs} ms (${res.beforeWidth}×${res.beforeHeight} → ${res.afterWidth}×${res.afterHeight}). Descarga instantánea lista.`
      );
      onLogDiagnostic?.('AI_ENHANCE', `${activeSource.name} (${res.durationMs}ms)`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Error al mejorar la imagen.');
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleEnhanceAllSources() {
    if (sources.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setProcessProgress({ done: 0, total: sources.length });
    setStatusMessage(`Mejorando lote de ${sources.length} imágenes con ${selectedModel.displayName}...`);
    const t0 = performance.now();
    try {
      for (let i = 0; i < sources.length; i++) {
        const src = sources[i];
        const res = await enhanceSingleImage({
          source: src,
          model: selectedModel,
          scale: outputScale,
          tileMode,
          exportFormat
        });
        setResultsById((prev) => ({ ...prev, [src.id]: res }));
        setProcessProgress({ done: i + 1, total: sources.length });
      }
      const totalMs = Math.round(performance.now() - t0);
      setStatusMessage(
        `${sources.length} imágenes mejoradas y pre-codificadas en ${(totalMs / 1000).toFixed(2)} s. Listas para descarga instantánea.`
      );
      onLogDiagnostic?.('AI_ENHANCE_BATCH', `${sources.length} páginas en ${totalMs}ms`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Error al procesar lote de imágenes.');
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleDownloadOneByOne() {
    const targets = enhancedList.length > 0 ? enhancedList : activeResult ? [activeResult] : [];
    if (targets.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      const baseTitle =
        mangaCandidates.find((m) => m.id === selectedLibraryMangaId)?.title ||
        targets[0]?.name.replace(/\.[^.]+$/, '') ||
        'Kuro_IA';
      const info = await exportEnhancedIndividually(targets, baseTitle);
      setStatusMessage(
        `Descarga individual completada (${info.count} archivo${info.count > 1 ? 's' : ''}) en ${info.durationMs} ms.`
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function handleDownloadSingleArchive() {
    const targets = enhancedList;
    if (targets.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      const baseTitle =
        mangaCandidates.find((m) => m.id === selectedLibraryMangaId)?.title ||
        targets[0]?.name.replace(/\.[^.]+$/, '') ||
        'Kuro_IA_Pack';
      const info = await exportEnhancedAsSingleArchive(targets, baseTitle, archiveFormat);
      const mb = (info.sizeBytes / (1024 * 1024)).toFixed(2);
      setStatusMessage(
        `Archivo único ${info.filename} (${mb} MB) empaquetado y descargado en ${info.durationMs} ms.`
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function handleSaveToLibrary() {
    if (enhancedList.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      const sourceManga = mangaCandidates.find((m) => m.id === selectedLibraryMangaId);
      const baseTitle = sourceManga
        ? `${sourceManga.title} [IA ${outputScale}×]`
        : `${sources[0]?.name.replace(/\.[^.]+$/, '') || 'Imágenes'} [IA ${outputScale}×]`;

      const pageBlobs = sources.map((s) => resultsById[s.id]?.outputBlob || s.blob);
      const id = `manga_ia_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const cover = await generateCoverThumbnail(pageBlobs[0]);
      const cbzBytes = await buildFastCbzArchive(
        pageBlobs.map((blob, idx) => ({
          filename: `p_${String(idx + 1).padStart(4, '0')}.${resultsById[sources[idx]?.id]?.outputExt || 'webp'}`,
          blob
        }))
      );
      await KuroBinaryDb.put(id, { kind: 'manga-pages', pages: pageBlobs });

      const newItem: MangaItem = {
        id,
        title: baseTitle,
        originalFilename: `${baseTitle.replace(/[^a-zA-Z0-9._-]/g, '_')}.cbz`,
        author: sourceManga?.author || 'Mejora IA Local',
        description: `Mejorado con ${selectedModel.displayName} (${outputScale}×). ${pageBlobs.length} páginas.`,
        format: 'cbz',
        coverPath: cover,
        pageCount: pageBlobs.length,
        currentPage: 1,
        scrollPosition: 0,
        lastReadDate: 0,
        addedDate: Date.now(),
        status: 'reading',
        collections: sourceManga?.collections || ['manga'],
        tags: ['IA HD', `${outputScale}x`],
        genre: sourceManga?.genre || 'Manga',
        readingDirection: sourceManga?.readingDirection || 'rtl',
        fileSize: cbzBytes.byteLength,
        isFavorite: false,
        chapters: [
          {
            id: `${id}_ch1`,
            mangaId: id,
            title: 'Capítulo HD',
            chapterNumber: 1,
            pageCount: pageBlobs.length,
            currentPage: 1,
            isRead: false
          }
        ],
        storageType: 'internal',
        isAvailable: true,
        language: sourceManga?.language || 'es'
      };
      onSaveEnhancedMangaToLibrary(newItem);
      setStatusMessage(`"${baseTitle}" guardado en tu biblioteca correctamente.`);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4">
      <div
        className="relative w-full max-w-5xl max-h-[94vh] flex flex-col rounded-3xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--kuro-bg-surface)',
          borderColor: 'var(--kuro-border)'
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-card)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--kuro-accent-subtle)', color: 'var(--kuro-accent)' }}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Estudio de Mejora IA · Súper Resolución
              </h2>
              <p className="text-xs truncate" style={{ color: 'var(--kuro-text-secondary)' }}>
                Carga 1 o varias imágenes, elige tu modo y pulsa "Mejorar imagen" debajo de la vista previa
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Step 1: Source Selector (Multi-image Device Upload OR Library Manga) */}
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-kuro text-xs font-bold px-2 py-0.5 rounded-md bg-violet-500/20 text-violet-300">
                  PASO 1
                </span>
                <span className="text-sm font-bold">Selecciona tus imágenes o un manga de tu biblioteca</span>
              </div>
              {sources.length > 0 && (
                <button
                  onClick={handleClearAllSources}
                  className="text-xs font-semibold px-2.5 py-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Vaciar ({sources.length})
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleAddDeviceFiles(e.target.files);
                e.currentTarget.value = '';
              }}
            />

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-transform active:scale-95"
                style={{ backgroundColor: 'var(--kuro-accent)', color: '#fff' }}
              >
                {sources.length > 0 ? <Plus className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                {sources.length > 0 ? 'Añadir más imágenes' : 'Elegir imágenes (1 o varias)'}
              </button>

              {mangaCandidates.length > 0 && (
                <select
                  value={selectedLibraryMangaId}
                  onChange={(e) => {
                    const found = mangaCandidates.find((m) => m.id === e.target.value);
                    if (found) loadFromLibraryManga(found);
                  }}
                  className="px-3 py-2.5 rounded-xl text-sm font-medium border outline-none min-w-[210px] flex-1 sm:flex-none"
                  style={{
                    backgroundColor: 'var(--kuro-bg-elevated)',
                    borderColor: 'var(--kuro-border)',
                    color: 'var(--kuro-text-primary)'
                  }}
                >
                  <option value="">O cargar manga/cómic de la biblioteca...</option>
                  {mangaCandidates.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.pageCount} págs · {m.format.toUpperCase()})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Thumbnail Queue Strip for Multi-image selection */}
            {sources.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1">
                {sources.map((src, idx) => {
                  const isActive = idx === activeIndex;
                  const isEnhanced = Boolean(resultsById[src.id]);
                  return (
                    <div
                      key={src.id}
                      onClick={() => setActiveIndex(idx)}
                      className={`relative shrink-0 w-16 h-20 rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                        isActive ? 'scale-105' : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{
                        borderColor: isActive
                          ? 'var(--kuro-accent)'
                          : isEnhanced
                            ? 'var(--kuro-success)'
                            : 'var(--kuro-border)'
                      }}
                    >
                      <img src={src.previewUrl} alt={src.name} className="w-full h-full object-cover" />
                      <span className="font-mono-kuro absolute bottom-1 left-1 text-[10px] font-bold px-1 rounded bg-black/75 text-white">
                        {idx + 1}
                      </span>
                      {isEnhanced && (
                        <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center">
                          <CheckCircle2 className="w-3 h-3" />
                        </span>
                      )}
                      <button
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleRemoveSource(src.id);
                        }}
                        className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-rose-600"
                        title="Quitar imagen"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2: Mode / Model / Scale Selection (NO auto-processing) */}
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-mono-kuro text-xs font-bold px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300">
                  PASO 2
                </span>
                <span className="text-sm font-bold">Configura el modo IA antes de mejorar</span>
              </div>
              <span className="text-xs font-mono-kuro" style={{ color: 'var(--kuro-text-muted)' }}>
                Sin inicio automático — control manual total
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {AI_MODEL_CATALOG.map((model) => {
                const selected = selectedModel.id === model.id;
                return (
                  <button
                    key={model.id}
                    onClick={() => setSelectedModel(model)}
                    className="text-left p-3 rounded-xl border transition-all"
                    style={{
                      backgroundColor: selected ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-elevated)',
                      borderColor: selected ? 'var(--kuro-accent)' : 'var(--kuro-border)'
                    }}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-xs font-extrabold truncate">{model.displayName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span
                        className="text-[10px] font-mono-kuro font-bold px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.08)',
                          color: selected ? '#fff' : 'var(--kuro-accent-secondary)'
                        }}
                      >
                        {model.shortBadge}
                      </span>
                      <span className="text-[10px] font-mono-kuro" style={{ color: 'var(--kuro-text-muted)' }}>
                        {model.approximateSizeMb}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug line-clamp-2" style={{ color: 'var(--kuro-text-secondary)' }}>
                      {model.recommendedFor}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Scale, Tile Mode & Fast Format */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--kuro-text-secondary)' }}>
                  <Layers className="w-3.5 h-3.5" /> Escala de salida
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {([2, 4] as AiOutputScaleFactor[]).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setOutputScale(sc)}
                      className="py-2 rounded-xl text-xs font-bold border transition-colors"
                      style={{
                        backgroundColor: outputScale === sc ? 'var(--kuro-accent)' : 'var(--kuro-bg-elevated)',
                        borderColor: outputScale === sc ? 'var(--kuro-accent)' : 'var(--kuro-border)',
                        color: outputScale === sc ? '#fff' : 'var(--kuro-text-primary)'
                      }}
                    >
                      {sc}× HD IA
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--kuro-text-secondary)' }}>
                  <Cpu className="w-3.5 h-3.5" /> Modo de proceso
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'conservative', label: 'Ligero' },
                      { id: 'balanced', label: 'Equilibrio' },
                      { id: 'high', label: 'Ultra' }
                    ] as Array<{ id: AiTileQualityModeId; label: string }>
                  ).map((tm) => (
                    <button
                      key={tm.id}
                      onClick={() => setTileMode(tm.id)}
                      className="py-2 rounded-xl text-xs font-bold border transition-colors"
                      style={{
                        backgroundColor: tileMode === tm.id ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-elevated)',
                        borderColor: tileMode === tm.id ? 'var(--kuro-accent)' : 'var(--kuro-border)',
                        color: 'var(--kuro-text-primary)'
                      }}
                    >
                      {tm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--kuro-text-secondary)' }}>
                  <Zap className="w-3.5 h-3.5 text-emerald-400" /> Formato de descarga rápida
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'webp', label: 'WebP Veloz' },
                      { id: 'png', label: 'PNG Lossless' },
                      { id: 'jpeg', label: 'JPEG HD' }
                    ] as Array<{ id: 'webp' | 'png' | 'jpeg'; label: string }>
                  ).map((fmt) => (
                    <button
                      key={fmt.id}
                      onClick={() => setExportFormat(fmt.id)}
                      className="py-2 rounded-xl text-xs font-bold border transition-colors"
                      style={{
                        backgroundColor: exportFormat === fmt.id ? 'rgba(16,185,129,0.18)' : 'var(--kuro-bg-elevated)',
                        borderColor: exportFormat === fmt.id ? 'var(--kuro-success)' : 'var(--kuro-border)',
                        color: 'var(--kuro-text-primary)'
                      }}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Image Preview + Explicit "Mejorar imagen" Button DIRECTLY BELOW THE IMAGE */}
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono-kuro text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300">
                  VISTA PREVIA
                </span>
                {activeSource ? (
                  <span className="text-xs font-mono-kuro truncate" style={{ color: 'var(--kuro-text-secondary)' }}>
                    {activeSource.name} · {activeSource.width}×{activeSource.height}
                    {activeResult ? ` → ${activeResult.afterWidth}×${activeResult.afterHeight} (${activeResult.durationMs} ms)` : ' (Original sin procesar)'}
                  </span>
                ) : (
                  <span className="text-xs" style={{ color: 'var(--kuro-text-muted)' }}>
                    Ninguna imagen cargada todavía
                  </span>
                )}
              </div>

              {sources.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={activeIndex <= 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                    className="p-1.5 rounded-lg border disabled:opacity-35"
                    style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-elevated)' }}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono-kuro text-xs font-bold px-2">
                    {activeIndex + 1} / {sources.length}
                  </span>
                  <button
                    disabled={activeIndex >= sources.length - 1}
                    onClick={() => setActiveIndex((i) => Math.min(sources.length - 1, i + 1))}
                    className="p-1.5 rounded-lg border disabled:opacity-35"
                    style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-elevated)' }}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Preview Canvas / Split Slider */}
            {!activeSource ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="h-64 sm:h-80 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-violet-500/60 transition-colors"
                style={{ borderColor: 'var(--kuro-border-subtle)', backgroundColor: 'var(--kuro-bg-base)' }}
              >
                <FileImage className="w-10 h-10" style={{ color: 'var(--kuro-accent)' }} />
                <div className="text-center px-4">
                  <p className="text-sm font-bold">Pulsa para seleccionar 1 o múltiples imágenes</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--kuro-text-secondary)' }}>
                    La mejora NO empezará sola: tú eliges el modo y pulsas "Mejorar imagen"
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {activeResult && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-xl p-1 border" style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}>
                      {(
                        [
                          { id: 'before', label: 'Antes' },
                          { id: 'split', label: 'Dividido' },
                          { id: 'after', label: 'Después (IA)' }
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setViewMode(tab.id)}
                          className="px-3 py-1 rounded-lg text-xs font-bold transition-colors"
                          style={{
                            backgroundColor: viewMode === tab.id ? 'var(--kuro-accent)' : 'transparent',
                            color: viewMode === tab.id ? '#fff' : 'var(--kuro-text-secondary)'
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    {viewMode === 'split' && (
                      <div className="flex items-center gap-2 text-xs">
                        <span style={{ color: 'var(--kuro-text-secondary)' }}>Comparador:</span>
                        <input
                          type="range"
                          min={5}
                          max={95}
                          value={splitPercent}
                          onChange={(e) => setSplitPercent(Number(e.target.value))}
                          className="w-32 accent-violet-500"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div
                  className="relative w-full h-72 sm:h-96 rounded-2xl overflow-hidden border flex items-center justify-center select-none"
                  style={{ backgroundColor: '#040507', borderColor: 'var(--kuro-border)' }}
                >
                  {!activeResult || viewMode === 'before' ? (
                    <img
                      src={activeSource.previewUrl}
                      alt={activeSource.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : viewMode === 'after' ? (
                    <img
                      src={activeResult.afterUrl}
                      alt={`${activeSource.name} IA`}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <img
                        src={activeSource.previewUrl}
                        alt="Original"
                        className="max-w-full max-h-full object-contain"
                      />
                      <img
                        src={activeResult.afterUrl}
                        alt="Mejorada IA"
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                        style={{ clipPath: `inset(0 0 0 ${splitPercent}%)` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-violet-400 shadow-[0_0_12px_rgba(139,92,246,0.9)] pointer-events-none"
                        style={{ left: `${splitPercent}%` }}
                      />
                      <span className="font-mono-kuro absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded bg-black/75 text-zinc-300">
                        ANTES ({activeResult.beforeWidth}×{activeResult.beforeHeight})
                      </span>
                      <span className="font-mono-kuro absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded bg-violet-600/90 text-white">
                        DESPUÉS ({activeResult.afterWidth}×{activeResult.afterHeight})
                      </span>
                    </div>
                  )}

                  {!activeResult && !isProcessing && (
                    <span className="font-mono-kuro absolute bottom-2 left-2 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-black/75 text-zinc-200 border border-white/10">
                      Original · Pulsa "Mejorar imagen" abajo para procesar
                    </span>
                  )}

                  {isProcessing && (
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5">
                      <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
                      <p className="text-sm font-bold text-white">
                        Procesando {processProgress.done} / {processProgress.total}...
                      </p>
                    </div>
                  )}
                </div>

                {/* NEW DEDICATED BUTTON DIRECTLY BELOW THE IMAGE PREVIEW */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    disabled={!activeSource || isProcessing}
                    onClick={handleEnhanceActiveOnly}
                    className="flex-1 min-w-[200px] py-3 px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] disabled:opacity-50"
                    style={{ backgroundColor: 'var(--kuro-accent)', color: '#fff' }}
                  >
                    {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Mejorar imagen
                  </button>

                  {sources.length > 1 && (
                    <button
                      disabled={isProcessing}
                      onClick={handleEnhanceAllSources}
                      className="flex-1 min-w-[200px] py-3 px-4 rounded-2xl text-sm font-extrabold border flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--kuro-bg-elevated)',
                        borderColor: 'var(--kuro-accent)',
                        color: 'var(--kuro-text-primary)'
                      }}
                    >
                      <Layers className="w-4 h-4 text-violet-400" />
                      Mejorar todas ({sources.length})
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Status / Speed Telemetry */}
            {statusMessage && (
              <div
                className="rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 border"
                style={{
                  backgroundColor: 'var(--kuro-bg-elevated)',
                  borderColor: 'var(--kuro-border)',
                  color: 'var(--kuro-text-secondary)'
                }}
              >
                <Zap className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{statusMessage}</span>
              </div>
            )}
          </div>

          {/* Step 4: Instant Download Options (One by One OR Single Archive) */}
          {enhancedList.length > 0 && (
            <div
              className="rounded-2xl border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--kuro-bg-card)',
                borderColor: 'rgba(16, 185, 129, 0.35)'
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold flex items-center gap-2">
                    <Download className="w-4 h-4 text-emerald-400" />
                    Descarga instantánea ({enhancedList.length} {enhancedList.length === 1 ? 'imagen lista' : 'imágenes listas'})
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--kuro-text-secondary)' }}>
                    Bytes pre-codificados en memoria — elige si descargar de una en una o todo en un archivo.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <span style={{ color: 'var(--kuro-text-secondary)' }}>Formato archivo único:</span>
                  {(['cbz', 'zip'] as const).map((ext) => (
                    <button
                      key={ext}
                      onClick={() => setArchiveFormat(ext)}
                      className="px-2.5 py-1 rounded-lg font-mono-kuro font-bold border uppercase"
                      style={{
                        backgroundColor: archiveFormat === ext ? 'var(--kuro-accent)' : 'var(--kuro-bg-elevated)',
                        borderColor: archiveFormat === ext ? 'var(--kuro-accent)' : 'var(--kuro-border)',
                        color: archiveFormat === ext ? '#fff' : 'var(--kuro-text-secondary)'
                      }}
                    >
                      .{ext}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  disabled={isExporting}
                  onClick={handleDownloadOneByOne}
                  className="py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Descargar de una en una ({enhancedList.length})
                </button>

                <button
                  disabled={isExporting}
                  onClick={handleDownloadSingleArchive}
                  className="py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold border flex items-center justify-center gap-2 transition-colors"
                  style={{
                    backgroundColor: 'var(--kuro-bg-elevated)',
                    borderColor: 'var(--kuro-success)',
                    color: 'var(--kuro-text-primary)'
                  }}
                >
                  {archiveFormat === 'cbz' ? <Archive className="w-4 h-4 text-emerald-400" /> : <FolderArchive className="w-4 h-4 text-emerald-400" />}
                  Descargar en un archivo (.{archiveFormat})
                </button>

                <button
                  disabled={isExporting}
                  onClick={handleSaveToLibrary}
                  className="py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold border flex items-center justify-center gap-2 transition-colors"
                  style={{
                    backgroundColor: 'var(--kuro-bg-elevated)',
                    borderColor: 'var(--kuro-border)',
                    color: 'var(--kuro-text-primary)'
                  }}
                >
                  <Save className="w-4 h-4 text-violet-400" />
                  Guardar en Biblioteca
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
