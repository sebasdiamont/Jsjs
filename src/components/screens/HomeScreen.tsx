import React from 'react';
import {
  BookOpen,
  ChevronRight,
  Clock,
  CloudDownload,
  Film,
  Heart,
  Layers,
  Lock,
  Play,
  Plus,
  Sparkles,
  Upload
} from 'lucide-react';
import { Collection, MangaItem, NavTab, getProgressPercent, isBookFormat } from '../../types/kuro';
import { KuroStrings } from '../../theme/strings';

interface HomeScreenProps {
  mangas: MangaItem[];
  collections: Collection[];
  strings: KuroStrings;
  videoCount: number;
  vaultItemCount: number;
  onReadManga: (m: MangaItem) => void;
  onOpenDetails: (m: MangaItem) => void;
  onOpenImport: () => void;
  onOpenEnhancer: () => void;
  onOpenAutoManga: () => void;
  onSelectCollection: (collectionId: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  mangas,
  collections,
  strings,
  videoCount,
  vaultItemCount,
  onReadManga,
  onOpenDetails,
  onOpenImport,
  onOpenEnhancer,
  onOpenAutoManga,
  onSelectCollection,
  onNavigateTab
}) => {
  const recentReads = [...mangas]
    .filter((m) => m.lastReadDate > 0)
    .sort((a, b) => b.lastReadDate - a.lastReadDate);

  const heroItem = recentReads[0] || mangas[0] || null;
  const recentlyAdded = [...mangas].sort((a, b) => b.addedDate - a.addedDate).slice(0, 10);
  const favorites = mangas.filter((m) => m.isFavorite).slice(0, 10);

  if (mangas.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto px-4 py-8 pb-24">
        <div className="max-w-3xl mx-auto space-y-6">
          <div
            className="rounded-3xl border overflow-hidden shadow-2xl"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="relative h-56 sm:h-64 w-full overflow-hidden">
              <img
                src="/assets/img_library_empty_1796813518999.jpg"
                alt="Kuro Library"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0F15] via-black/40 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5">
                <span className="font-mono-kuro text-[11px] font-bold px-2.5 py-1 rounded-full bg-violet-600/90 text-white">
                  KURO LIBRARY · 100% LOCAL
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold mt-2">{strings.emptyHomeTitle}</h1>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <p className="text-sm leading-relaxed" style={{ color: 'var(--kuro-text-secondary)' }}>
                {strings.emptyHomeDesc}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  onClick={onOpenImport}
                  className="py-3 px-4 rounded-2xl text-sm font-extrabold text-white flex items-center justify-center gap-2 transition-transform active:scale-95"
                  style={{ backgroundColor: 'var(--kuro-accent)' }}
                >
                  <Upload className="w-4 h-4" />
                  {strings.importFilesBtn}
                </button>
                <button
                  onClick={onOpenEnhancer}
                  className="py-3 px-4 rounded-2xl text-sm font-bold border flex items-center justify-center gap-2 hover:bg-white/5"
                  style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
                >
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  Mejorar Imagen IA
                </button>
                <button
                  onClick={() => onNavigateTab('WEB')}
                  className="py-3 px-4 rounded-2xl text-sm font-bold border flex items-center justify-center gap-2 hover:bg-white/5"
                  style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
                >
                  <CloudDownload className="w-4 h-4 text-sky-400" />
                  Zona Web + AdGuard
                </button>
              </div>
            </div>
          </div>

          {/* Quick Spaces */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { tab: 'LIBRARY' as NavTab, title: 'Biblioteca', sub: `${mangas.length} títulos`, icon: <BookOpen className="w-5 h-5 text-violet-400" /> },
              { tab: 'VIDEOS' as NavTab, title: 'Vídeos', sub: `${videoCount} archivos`, icon: <Film className="w-5 h-5 text-sky-400" /> },
              { tab: 'PRIVATE' as NavTab, title: 'Bóveda Privada', sub: `${vaultItemCount} cifrados`, icon: <Lock className="w-5 h-5 text-emerald-400" /> },
              { tab: 'SERIES' as NavTab, title: 'Series', sub: 'Tomos y sagas', icon: <Layers className="w-5 h-5 text-amber-400" /> }
            ].map((sp) => (
              <button
                key={sp.tab}
                onClick={() => onNavigateTab(sp.tab)}
                className="p-4 rounded-2xl border text-left hover:border-violet-500/40 transition-colors"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <div className="mb-2">{sp.icon}</div>
                <p className="text-sm font-extrabold">{sp.title}</p>
                <p className="font-mono-kuro text-[11px] mt-0.5" style={{ color: 'var(--kuro-text-muted)' }}>
                  {sp.sub}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const heroProgress = heroItem ? getProgressPercent(heroItem) : 0;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 pb-24">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Quick Action Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenImport}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            <Plus className="w-4 h-4" /> Importar
          </button>
          <button
            onClick={onOpenEnhancer}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <Sparkles className="w-4 h-4 text-violet-400" /> Mejorar HD / IA
          </button>
          <button
            onClick={onOpenAutoManga}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <CloudDownload className="w-4 h-4 text-sky-400" /> Manga por URL
          </button>
          <button
            onClick={() => onNavigateTab('WEB')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            Zona Web · AdGuard
          </button>
        </div>

        {/* Hero Continue Reading Spotlight */}
        {heroItem && (
          <div
            className="rounded-3xl border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-center sm:items-stretch overflow-hidden relative"
            style={{
              backgroundColor: 'var(--kuro-bg-card)',
              borderColor: 'var(--kuro-border)'
            }}
          >
            <div
              onClick={() => onOpenDetails(heroItem)}
              className="w-28 sm:w-36 aspect-[2/3] rounded-2xl overflow-hidden shrink-0 bg-zinc-900 border border-white/10 cursor-pointer shadow-lg"
            >
              {heroItem.coverPath ? (
                <img src={heroItem.coverPath} alt={heroItem.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-900/50 to-black">
                  <BookOpen className="w-8 h-8 text-violet-300" />
                </div>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0 text-center sm:text-left">
              <div>
                <span className="font-mono-kuro text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300">
                  {heroItem.lastReadDate > 0 ? strings.continueReading : strings.featuredReading}
                </span>
                <h2
                  onClick={() => onOpenDetails(heroItem)}
                  className="text-lg sm:text-2xl font-extrabold mt-2.5 line-clamp-2 cursor-pointer hover:underline"
                >
                  {heroItem.title}
                </h2>
                <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--kuro-text-secondary)' }}>
                  {heroItem.author} · {heroItem.format.toUpperCase()} · {heroItem.currentPage}/{heroItem.pageCount}{' '}
                  {isBookFormat(heroItem.format) ? 'caps' : 'págs'}
                </p>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${heroProgress}%`, backgroundColor: 'var(--kuro-accent)' }}
                    />
                  </div>
                  <span className="font-mono-kuro text-xs font-bold">{heroProgress}%</span>
                </div>

                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <button
                    onClick={() => onReadManga(heroItem)}
                    className="px-5 py-2.5 rounded-xl text-sm font-extrabold text-white flex items-center gap-2"
                    style={{ backgroundColor: 'var(--kuro-accent)' }}
                  >
                    <Play className="w-4 h-4 fill-current" /> {strings.readBtn}
                  </button>
                  <button
                    onClick={() => onOpenDetails(heroItem)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold border hover:bg-white/5"
                    style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-elevated)' }}
                  >
                    Detalles
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recently Added Rail */}
        {recentlyAdded.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                <Clock className="w-4 h-4 text-violet-400" /> {strings.recentlyAdded}
              </h3>
              <button
                onClick={() => onNavigateTab('LIBRARY')}
                className="text-xs font-bold flex items-center gap-0.5 hover:underline"
                style={{ color: 'var(--kuro-accent-secondary)' }}
              >
                {strings.viewAll} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {recentlyAdded.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onReadManga(item)}
                  className="w-32 sm:w-36 shrink-0 rounded-2xl border overflow-hidden cursor-pointer hover:border-violet-500/50 transition-colors"
                  style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                >
                  <div className="aspect-[2/3] bg-zinc-900 relative">
                    {item.coverPath ? (
                      <img src={item.coverPath} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-2 text-center bg-gradient-to-br from-violet-950/50 to-black">
                        <BookOpen className="w-6 h-6 text-violet-400" />
                      </div>
                    )}
                    <span className="font-mono-kuro absolute top-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/75 text-white uppercase">
                      {item.format}
                    </span>
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-bold truncate">{item.title}</p>
                    <p className="font-mono-kuro text-[10px]" style={{ color: 'var(--kuro-text-muted)' }}>
                      {item.currentPage}/{item.pageCount}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Favorites Rail */}
        {favorites.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-400 fill-rose-400" /> {strings.yourFavorites}
            </h3>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {favorites.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onReadManga(item)}
                  className="w-32 sm:w-36 shrink-0 rounded-2xl border overflow-hidden cursor-pointer hover:border-rose-500/40"
                  style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                >
                  <div className="aspect-[2/3] bg-zinc-900">
                    {item.coverPath ? (
                      <img src={item.coverPath} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-zinc-900">
                        <BookOpen className="w-6 h-6 text-rose-400" />
                      </div>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-bold truncate">{item.title}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Quick Collections */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-extrabold">{strings.quickCollections}</h3>
            <button
              onClick={() => onNavigateTab('COLLECTIONS')}
              className="text-xs font-bold flex items-center gap-0.5 hover:underline"
              style={{ color: 'var(--kuro-accent-secondary)' }}
            >
              {strings.viewAll} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {collections.slice(0, 6).map((col) => {
              const count = mangas.filter((m) => m.collections.includes(col.id)).length;
              return (
                <button
                  key={col.id}
                  onClick={() => onSelectCollection(col.id)}
                  className="p-3 rounded-2xl border text-left hover:border-violet-500/40 transition-colors"
                  style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                >
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full mb-1.5"
                    style={{ backgroundColor: col.color }}
                  />
                  <p className="text-xs font-bold truncate">{col.name}</p>
                  <p className="font-mono-kuro text-[10px]" style={{ color: 'var(--kuro-text-muted)' }}>
                    {count} títulos
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
