import React from 'react';
import {
  ArrowUpDown,
  Filter,
  Grid,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  X
} from 'lucide-react';
import { Collection, ReadingStatus, SortOption, SupportedFormat, ViewMode } from '../types/kuro';
import { LibraryFilters } from '../state/useKuroState';
import { KuroStrings } from '../theme/strings';

interface HeaderAndFiltersProps {
  filters: LibraryFilters;
  onChangeFilters: (next: LibraryFilters) => void;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  sortBy: SortOption;
  sortOrder: 'asc' | 'desc';
  onChangeSort: (s: SortOption) => void;
  collections: Collection[];
  onOpenImport: () => void;
  strings: KuroStrings;
  totalCount: number;
}

export const HeaderAndFilters: React.FC<HeaderAndFiltersProps> = ({
  filters,
  onChangeFilters,
  viewMode,
  onChangeViewMode,
  sortBy,
  sortOrder,
  onChangeSort,
  collections,
  onOpenImport,
  strings,
  totalCount
}) => {
  const [showFilters, setShowFilters] = React.useState(false);

  const hasFilters =
    filters.selectedFormat !== 'all' ||
    filters.selectedStatus !== 'all' ||
    filters.selectedCollectionId !== null ||
    filters.favoritesOnly ||
    filters.searchQuery.trim().length > 0;

  return (
    <div className="px-4 pt-3 pb-2 space-y-2.5 max-w-6xl mx-auto w-full">
      {/* Top Search & Actions Row */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex-1 min-w-[200px] flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border"
          style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--kuro-text-muted)' }} />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => onChangeFilters({ ...filters, searchQuery: e.target.value })}
            placeholder={strings.searchPlaceholder}
            className="w-full bg-transparent outline-none text-sm"
            style={{ color: 'var(--kuro-text-primary)' }}
          />
          {filters.searchQuery && (
            <button
              onClick={() => onChangeFilters({ ...filters, searchQuery: '' })}
              className="p-0.5 rounded-full hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFilters((v) => !v)}
          className="px-3 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-colors"
          style={{
            backgroundColor: showFilters || hasFilters ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-card)',
            borderColor: showFilters || hasFilters ? 'var(--kuro-accent)' : 'var(--kuro-border)',
            color: 'var(--kuro-text-primary)'
          }}
        >
          <Filter className="w-4 h-4" />
          <span className="hidden sm:inline">Filtros</span>
          <span className="font-mono-kuro opacity-75">({totalCount})</span>
        </button>

        {/* View Mode Switcher */}
        <div
          className="flex items-center rounded-2xl border p-0.5"
          style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
        >
          {(
            [
              { id: 'grid-large', icon: <LayoutGrid className="w-4 h-4" />, title: 'Cuadrícula grande' },
              { id: 'grid-compact', icon: <Grid className="w-4 h-4" />, title: 'Compacta' },
              { id: 'list', icon: <List className="w-4 h-4" />, title: 'Lista' }
            ] as Array<{ id: ViewMode; icon: React.ReactNode; title: string }>
          ).map((v) => (
            <button
              key={v.id}
              onClick={() => onChangeViewMode(v.id)}
              title={v.title}
              className="p-2 rounded-xl transition-colors"
              style={{
                backgroundColor: viewMode === v.id ? 'var(--kuro-accent)' : 'transparent',
                color: viewMode === v.id ? '#fff' : 'var(--kuro-text-secondary)'
              }}
            >
              {v.icon}
            </button>
          ))}
        </div>

        <button
          onClick={onOpenImport}
          className="px-3.5 py-2.5 rounded-2xl text-xs font-extrabold flex items-center gap-1.5 text-white transition-transform active:scale-95"
          style={{ backgroundColor: 'var(--kuro-accent)' }}
        >
          <Plus className="w-4 h-4" />
          <span>Importar</span>
        </button>
      </div>

      {/* Expandable Filter & Sort Bar */}
      {showFilters && (
        <div
          className="p-3.5 rounded-2xl border flex flex-wrap items-center gap-2.5"
          style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
        >
          <select
            value={filters.selectedFormat}
            onChange={(e) => onChangeFilters({ ...filters, selectedFormat: e.target.value as SupportedFormat | 'all' })}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold border outline-none"
            style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
          >
            <option value="all">Todos los formatos</option>
            <option value="cbz">CBZ</option>
            <option value="zip">ZIP</option>
            <option value="epub">EPUB</option>
            <option value="pdf">PDF</option>
            <option value="txt">TXT</option>
            <option value="md">Markdown</option>
            <option value="html">HTML</option>
            <option value="image">Imágenes</option>
          </select>

          <select
            value={filters.selectedStatus}
            onChange={(e) => onChangeFilters({ ...filters, selectedStatus: e.target.value as ReadingStatus | 'all' })}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold border outline-none"
            style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
          >
            <option value="all">Cualquier estado</option>
            <option value="reading">Leyendo</option>
            <option value="completed">Completado</option>
            <option value="plan_to_read">Pendiente</option>
            <option value="on_hold">En pausa</option>
            <option value="dropped">Abandonado</option>
          </select>

          <select
            value={filters.selectedCollectionId || ''}
            onChange={(e) => onChangeFilters({ ...filters, selectedCollectionId: e.target.value || null })}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold border outline-none"
            style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
          >
            <option value="">Todas las colecciones</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => onChangeFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1"
            style={{
              backgroundColor: filters.favoritesOnly ? 'rgba(245,158,11,0.18)' : 'var(--kuro-bg-elevated)',
              borderColor: filters.favoritesOnly ? 'var(--kuro-warning)' : 'var(--kuro-border)',
              color: filters.favoritesOnly ? '#FBBF24' : 'var(--kuro-text-secondary)'
            }}
          >
            <Star className="w-3.5 h-3.5" /> Favoritos
          </button>

          <div className="flex items-center gap-1 ml-auto">
            <ArrowUpDown className="w-3.5 h-3.5" style={{ color: 'var(--kuro-text-muted)' }} />
            <select
              value={sortBy}
              onChange={(e) => onChangeSort(e.target.value as SortOption)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
            >
              <option value="lastRead">Recientes ({sortOrder === 'desc' ? '↓' : '↑'})</option>
              <option value="title">Título</option>
              <option value="dateAdded">Fecha añadido</option>
              <option value="progress">Progreso</option>
              <option value="author">Autor</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
};
