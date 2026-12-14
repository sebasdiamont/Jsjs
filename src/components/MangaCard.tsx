import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Heart,
  MoreVertical,
  Play,
  Sparkles,
  Trash2,
  Edit3,
  FolderPlus
} from 'lucide-react';
import { MangaItem, ViewMode, getProgressPercent, isMangaFormat } from '../types/kuro';

interface MangaCardProps {
  manga: MangaItem;
  viewMode: ViewMode;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onOpenDetails: (m: MangaItem) => void;
  onRead: (m: MangaItem) => void;
  onToggleFavorite: (m: MangaItem) => void;
  onEdit: (m: MangaItem) => void;
  onDelete: (m: MangaItem) => void;
  onAddToCollection: (m: MangaItem) => void;
  onEnhance?: (m: MangaItem) => void;
}

export const MangaCard: React.FC<MangaCardProps> = ({
  manga,
  viewMode,
  selectionMode,
  isSelected,
  onToggleSelect,
  onOpenDetails,
  onRead,
  onToggleFavorite,
  onEdit,
  onDelete,
  onAddToCollection,
  onEnhance
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = getProgressPercent(manga);

  const handlePrimaryClick = () => {
    if (selectionMode && onToggleSelect) {
      onToggleSelect();
    } else {
      onOpenDetails(manga);
    }
  };

  if (viewMode === 'list') {
    return (
      <div
        onClick={handlePrimaryClick}
        className="relative flex items-center gap-3.5 p-3 rounded-2xl border cursor-pointer transition-all hover:border-violet-500/40"
        style={{
          backgroundColor: isSelected ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-card)',
          borderColor: isSelected ? 'var(--kuro-accent)' : 'var(--kuro-border)'
        }}
      >
        <div className="w-14 h-20 rounded-xl overflow-hidden shrink-0 bg-zinc-900 border border-white/10">
          {manga.coverPath ? (
            <img src={manga.coverPath} alt={manga.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-900/50 to-slate-900">
              <BookOpen className="w-5 h-5 text-violet-300" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold truncate">{manga.title}</h3>
            <span className="font-mono-kuro text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 uppercase shrink-0">
              {manga.format}
            </span>
          </div>
          <p className="text-xs truncate mt-0.5" style={{ color: 'var(--kuro-text-secondary)' }}>
            {manga.author} · {manga.pageCount} {isMangaFormat(manga.format) ? 'págs' : 'caps'}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${progress}%`, backgroundColor: 'var(--kuro-accent)' }}
              />
            </div>
            <span className="font-mono-kuro text-[10px]" style={{ color: 'var(--kuro-text-muted)' }}>
              {progress}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onRead(manga)}
            className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 text-white"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Leer
          </button>
          <button
            onClick={() => onToggleFavorite(manga)}
            className="p-2 rounded-xl hover:bg-white/10"
          >
            <Heart
              className={`w-4 h-4 ${manga.isFavorite ? 'fill-rose-500 text-rose-500' : ''}`}
              style={!manga.isFavorite ? { color: 'var(--kuro-text-muted)' } : undefined}
            />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handlePrimaryClick}
      className="group relative flex flex-col rounded-2xl border overflow-hidden cursor-pointer transition-all hover:-translate-y-0.5"
      style={{
        backgroundColor: 'var(--kuro-bg-card)',
        borderColor: isSelected ? 'var(--kuro-accent)' : 'var(--kuro-border)'
      }}
    >
      {/* Cover */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-950">
        {manga.coverPath ? (
          <img
            src={manga.coverPath}
            alt={manga.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-violet-950/60 via-slate-900 to-black">
            <BookOpen className="w-8 h-8 mb-2 text-violet-400" />
            <span className="text-xs font-bold line-clamp-3 text-zinc-200">{manga.title}</span>
          </div>
        )}

        {/* Format Badge */}
        <span className="font-mono-kuro absolute top-2 left-2 text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-black/75 text-white uppercase backdrop-blur-xs border border-white/10">
          {manga.format}
        </span>

        {/* Selection Check or Favorite Heart */}
        {selectionMode ? (
          <div className="absolute top-2 right-2">
            <div
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                isSelected ? 'bg-violet-600 border-violet-400 text-white' : 'bg-black/60 border-white/50'
              }`}
            >
              {isSelected && <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>
        ) : (
          <div className="absolute top-2 right-2 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => onToggleFavorite(manga)}
              className="w-7 h-7 rounded-full bg-black/65 backdrop-blur-xs flex items-center justify-center hover:bg-black/90"
            >
              <Heart className={`w-3.5 h-3.5 ${manga.isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white/80'}`} />
            </button>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="w-7 h-7 rounded-full bg-black/65 backdrop-blur-xs flex items-center justify-center hover:bg-black/90 text-white"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Quick Read Hover CTA */}
        {!selectionMode && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRead(manga);
            }}
            className="absolute bottom-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-lg flex items-center gap-1"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            <Play className="w-3 h-3 fill-current" /> Leer
          </button>
        )}

        {/* Progress Bar */}
        <div className="absolute bottom-0 inset-x-0 h-1 bg-black/60">
          <div
            className="h-full transition-all"
            style={{ width: `${progress}%`, backgroundColor: 'var(--kuro-accent)' }}
          />
        </div>
      </div>

      {/* Footer Metadata */}
      <div className="p-2.5 space-y-0.5">
        <h3 className="text-xs sm:text-sm font-bold leading-snug line-clamp-2">{manga.title}</h3>
        <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--kuro-text-muted)' }}>
          <span className="truncate">{manga.author}</span>
          <span className="font-mono-kuro shrink-0 ml-1">
            {manga.currentPage}/{manga.pageCount}
          </span>
        </div>
      </div>

      {/* Dropdown Menu */}
      {menuOpen && (
        <div
          className="absolute top-10 right-2 z-20 w-44 rounded-xl border shadow-2xl p-1 text-xs"
          style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border-subtle)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              setMenuOpen(false);
              onRead(manga);
            }}
            className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center gap-2 font-semibold"
          >
            <Play className="w-3.5 h-3.5" /> Leer ahora
          </button>
          {onEnhance && isMangaFormat(manga.format) && manga.format !== 'pdf' && (
            <button
              onClick={() => {
                setMenuOpen(false);
                onEnhance(manga);
              }}
              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center gap-2 font-semibold text-violet-300"
            >
              <Sparkles className="w-3.5 h-3.5" /> Mejorar con IA
            </button>
          )}
          <button
            onClick={() => {
              setMenuOpen(false);
              onAddToCollection(manga);
            }}
            className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center gap-2"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Colección
          </button>
          <button
            onClick={() => {
              setMenuOpen(false);
              onEdit(manga);
            }}
            className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center gap-2"
          >
            <Edit3 className="w-3.5 h-3.5" /> Editar metadatos
          </button>
          <button
            onClick={() => {
              setMenuOpen(false);
              onDelete(manga);
            }}
            className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-rose-500/20 text-rose-400 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" /> Eliminar
          </button>
        </div>
      )}
    </div>
  );
};
