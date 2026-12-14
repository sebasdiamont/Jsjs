import React, { useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  CloudDownload,
  Film,
  FolderPlus,
  Heart,
  Lock,
  SearchX,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { Collection, MangaItem, NavTab, ViewMode } from '../../types/kuro';
import { KuroStrings } from '../../theme/strings';
import { MangaCard } from '../MangaCard';

interface LibrarySectionSwitcherProps {
  activeSection: 'all' | 'manga' | 'books' | 'videos' | 'private';
  onSelectSection: (section: 'all' | 'manga' | 'books' | 'videos' | 'private') => void;
}

export const LibrarySectionSwitcherStrip: React.FC<LibrarySectionSwitcherProps> = ({
  activeSection,
  onSelectSection
}) => {
  const pills: Array<{ id: 'all' | 'manga' | 'books' | 'videos' | 'private'; label: string }> = [
    { id: 'all', label: 'Todo' },
    { id: 'manga', label: 'Manga' },
    { id: 'books', label: 'Libros' },
    { id: 'videos', label: 'Vídeos' },
    { id: 'private', label: 'Privado' }
  ];
  return (
    <div className="px-4 pt-2 pb-1 max-w-6xl mx-auto w-full flex items-center gap-1.5 overflow-x-auto">
      {pills.map((p) => {
        const active = activeSection === p.id;
        return (
          <button
            key={p.id}
            onClick={() => onSelectSection(p.id)}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0"
            style={{
              backgroundColor: active ? 'var(--kuro-accent)' : 'var(--kuro-bg-card)',
              borderColor: active ? 'var(--kuro-accent)' : 'var(--kuro-border)',
              color: active ? '#fff' : 'var(--kuro-text-secondary)'
            }}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
};

interface LibraryScreenProps {
  mangas: MangaItem[];
  collections: Collection[];
  viewMode: ViewMode;
  activeShelf: 'all' | 'manga' | 'books';
  hasActiveFilters: boolean;
  strings: KuroStrings;
  onChangeShelf: (s: 'all' | 'manga' | 'books') => void;
  onNavigateTab: (t: NavTab) => void;
  onClearFilters: () => void;
  onOpenImport: () => void;
  onOpenEnhancer: (m?: MangaItem) => void;
  onOpenAutoManga: () => void;
  onOpenAutoNovel: () => void;
  onOpenDetails: (m: MangaItem) => void;
  onRead: (m: MangaItem) => void;
  onToggleFavorite: (m: MangaItem) => void;
  onEdit: (m: MangaItem) => void;
  onDelete: (m: MangaItem) => void;
  onAddToCollection: (m: MangaItem) => void;
  onBatchFavorite: (ids: string[], fav: boolean) => void;
  onBatchDelete: (ids: string[]) => void;
  onBatchAddCollection: (ids: string[], collectionId: string) => void;
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  mangas,
  collections,
  viewMode,
  activeShelf,
  hasActiveFilters,
  strings,
  onChangeShelf,
  onNavigateTab,
  onClearFilters,
  onOpenImport,
  onOpenEnhancer,
  onOpenAutoManga,
  onOpenAutoNovel,
  onOpenDetails,
  onRead,
  onToggleFavorite,
  onEdit,
  onDelete,
  onAddToCollection,
  onBatchFavorite,
  onBatchDelete,
  onBatchAddCollection
}) => {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchColModal, setBatchColModal] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (next.length === 0) setSelectionMode(false);
      return next;
    });
  };

  const gridClass =
    viewMode === 'list'
      ? 'grid grid-cols-1 gap-2.5'
      : viewMode === 'grid-compact'
        ? 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5'
        : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5';

  return (
    <div className="flex-1 overflow-y-auto pb-24">
      <LibrarySectionSwitcherStrip
        activeSection={activeShelf}
        onSelectSection={(sec) => {
          if (sec === 'videos') onNavigateTab('VIDEOS');
          else if (sec === 'private') onNavigateTab('PRIVATE');
          else onChangeShelf(sec);
        }}
      />

      <div className="px-4 py-2 max-w-6xl mx-auto space-y-3">
        {/* Contextual Action Strip */}
        {!selectionMode ? (
          <div className="flex flex-wrap items-center gap-2">
            {(activeShelf === 'all' || activeShelf === 'manga') && (
              <>
                <button
                  onClick={onOpenAutoManga}
                  className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 hover:border-violet-500/60 transition-colors"
                  style={{
                    backgroundColor: 'var(--kuro-accent-subtle)',
                    borderColor: 'var(--kuro-accent)',
                    color: 'var(--kuro-text-primary)'
                  }}
                >
                  <CloudDownload className="w-4 h-4 text-violet-400" />
                  Manga por URL
                </button>
                <button
                  onClick={() => onOpenEnhancer()}
                  className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 hover:border-violet-500/50 transition-colors"
                  style={{
                    backgroundColor: 'var(--kuro-bg-card)',
                    borderColor: 'var(--kuro-border)',
                    color: 'var(--kuro-text-primary)'
                  }}
                >
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  Mejorar HD / IA
                </button>
              </>
            )}

            {(activeShelf === 'all' || activeShelf === 'books') && (
              <button
                onClick={onOpenAutoNovel}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 hover:border-sky-500/50 transition-colors"
                style={{
                  backgroundColor: 'var(--kuro-bg-card)',
                  borderColor: 'var(--kuro-border)',
                  color: 'var(--kuro-text-primary)'
                }}
              >
                <BookOpen className="w-4 h-4 text-sky-400" />
                Novela por URL (EPUB)
              </button>
            )}

            {mangas.length > 0 && (
              <button
                onClick={() => setSelectionMode(true)}
                className="ml-auto px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <CheckSquare className="w-3.5 h-3.5" /> Seleccionar
              </button>
            )}
          </div>
        ) : (
          /* Batch Selection Bar */
          <div
            className="p-3 rounded-2xl border flex flex-wrap items-center gap-2"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-accent)' }}
          >
            <span className="font-mono-kuro text-xs font-bold px-2">{selectedIds.length} sel.</span>
            <button
              onClick={() => setSelectedIds(mangas.map((m) => m.id))}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white/10"
            >
              Todos
            </button>
            <button
              onClick={() => {
                onBatchFavorite(selectedIds, true);
                setSelectionMode(false);
                setSelectedIds([]);
              }}
              disabled={selectedIds.length === 0}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-300 flex items-center gap-1 disabled:opacity-40"
            >
              <Heart className="w-3.5 h-3.5" /> Favoritos
            </button>
            <button
              onClick={() => setBatchColModal(true)}
              disabled={selectedIds.length === 0}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-violet-500/20 text-violet-300 flex items-center gap-1 disabled:opacity-40"
            >
              <FolderPlus className="w-3.5 h-3.5" /> Colección
            </button>
            <button
              onClick={() => {
                onBatchDelete(selectedIds);
                setSelectionMode(false);
                setSelectedIds([]);
              }}
              disabled={selectedIds.length === 0}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500/20 text-rose-300 flex items-center gap-1 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" /> Eliminar
            </button>
            <button
              onClick={() => {
                setSelectionMode(false);
                setSelectedIds([]);
              }}
              className="ml-auto p-1.5 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Empty / Filtered Empty State */}
        {mangas.length === 0 ? (
          <div
            className="rounded-3xl border p-8 text-center space-y-3 mt-4"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-white/5">
              {hasActiveFilters ? (
                <SearchX className="w-6 h-6 text-amber-400" />
              ) : (
                <BookOpen className="w-6 h-6 text-violet-400" />
              )}
            </div>
            <h3 className="text-base font-extrabold">
              {hasActiveFilters ? strings.noMatchesTitle : strings.emptyLibraryTitle}
            </h3>
            <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--kuro-text-secondary)' }}>
              {hasActiveFilters ? strings.noMatchesDesc : strings.emptyLibraryDesc}
            </p>
            <div className="pt-2 flex justify-center gap-2">
              {hasActiveFilters ? (
                <button
                  onClick={onClearFilters}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--kuro-accent)' }}
                >
                  {strings.resetFilters}
                </button>
              ) : (
                <button
                  onClick={onOpenImport}
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
                  style={{ backgroundColor: 'var(--kuro-accent)' }}
                >
                  <Upload className="w-4 h-4" /> {strings.importFilesBtn}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className={gridClass}>
            {mangas.map((m) => (
              <MangaCard
                key={m.id}
                manga={m}
                viewMode={viewMode}
                selectionMode={selectionMode}
                isSelected={selectedIds.includes(m.id)}
                onToggleSelect={() => toggleSelect(m.id)}
                onOpenDetails={onOpenDetails}
                onRead={onRead}
                onToggleFavorite={onToggleFavorite}
                onEdit={onEdit}
                onDelete={onDelete}
                onAddToCollection={onAddToCollection}
                onEnhance={(item) => onOpenEnhancer(item)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Batch Collection Modal */}
      {batchColModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setBatchColModal(false)}>
          <div
            className="w-full max-w-sm rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold">Añadir {selectedIds.length} títulos a colección</h3>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {collections.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    onBatchAddCollection(selectedIds, c.id);
                    setBatchColModal(false);
                    setSelectionMode(false);
                    setSelectedIds([]);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 hover:bg-white/5"
                  style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-card)' }}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
