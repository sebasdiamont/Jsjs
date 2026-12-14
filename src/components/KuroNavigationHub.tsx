import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Download,
  Film,
  FolderKanban,
  Globe,
  History,
  Home,
  Layers,
  Lock,
  Menu,
  Settings,
  X
} from 'lucide-react';
import { NavTab } from '../types/kuro';
import { KuroStrings } from '../theme/strings';

interface KuroNavigationHubProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  strings: KuroStrings;
  activeDownloadCount: number;
  isVaultUnlocked: boolean;
}

export const KuroNavigationHub: React.FC<KuroNavigationHubProps> = ({
  activeTab,
  onSelectTab,
  strings,
  activeDownloadCount,
  isVaultUnlocked
}) => {
  const [hubOpen, setHubOpen] = useState(false);

  const primaryTabs: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'HOME', label: strings.tabHome, icon: <Home className="w-5 h-5" /> },
    { id: 'LIBRARY', label: strings.tabLibrary, icon: <BookOpen className="w-5 h-5" /> },
    { id: 'WEB', label: strings.tabWeb, icon: <Globe className="w-5 h-5" /> },
    { id: 'SERIES', label: strings.tabSeries, icon: <Layers className="w-5 h-5" /> }
  ];

  const secondaryTabs: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'DOWNLOADS', label: strings.tabDownloads, icon: <Download className="w-5 h-5" />, badge: activeDownloadCount },
    { id: 'VIDEOS', label: strings.tabVideos, icon: <Film className="w-5 h-5" /> },
    { id: 'PRIVATE', label: strings.tabPrivate, icon: <Lock className="w-5 h-5" /> },
    { id: 'COLLECTIONS', label: strings.tabCollections, icon: <FolderKanban className="w-5 h-5" /> },
    { id: 'HISTORY', label: strings.tabHistory, icon: <History className="w-5 h-5" /> },
    { id: 'SETTINGS', label: strings.tabSettings, icon: <Settings className="w-5 h-5" /> }
  ];

  const allTabs = [...primaryTabs, ...secondaryTabs];
  const isSecondaryActive = secondaryTabs.some((t) => t.id === activeTab);

  return (
    <>
      {/* Desktop Left Navigation Rail */}
      <aside
        className="hidden md:flex flex-col w-20 lg:w-56 shrink-0 border-r h-full py-4 px-2.5 gap-1.5 select-none"
        style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
      >
        <div className="flex items-center gap-2.5 px-2.5 pb-4 mb-1 border-b" style={{ borderColor: 'var(--kuro-border)' }}>
          <img
            src="/assets/kuro_reader_icon_1796814985430.jpg"
            alt="Kuro Library"
            className="w-9 h-9 rounded-xl object-cover shrink-0 border border-white/10"
          />
          <div className="hidden lg:block min-w-0">
            <p className="text-sm font-extrabold tracking-tight truncate">Kuro Library</p>
            <p className="font-mono-kuro text-[10px] truncate" style={{ color: 'var(--kuro-text-muted)' }}>
              LECTOR & IA STUDIO
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {allTabs.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all relative"
                style={{
                  backgroundColor: active ? 'var(--kuro-accent-subtle)' : 'transparent',
                  color: active ? 'var(--kuro-accent-secondary)' : 'var(--kuro-text-secondary)'
                }}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="hidden lg:inline truncate">{item.label}</span>
                {item.id === 'DOWNLOADS' && activeDownloadCount > 0 && (
                  <span className="lg:ml-auto font-mono-kuro text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-violet-600 text-white">
                    {activeDownloadCount}
                  </span>
                )}
                {item.id === 'PRIVATE' && isVaultUnlocked && (
                  <span className="hidden lg:inline ml-auto w-2 h-2 rounded-full bg-emerald-400" title="Bóveda desbloqueada" />
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Mobile Floating Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40">
        <div
          className="flex items-center justify-around px-2 py-1.5 rounded-2xl border shadow-2xl backdrop-blur-xl"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--kuro-bg-card) 92%, transparent)',
            borderColor: 'var(--kuro-border-subtle)'
          }}
        >
          {primaryTabs.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className="flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-colors min-w-[60px]"
                style={{
                  backgroundColor: active ? 'var(--kuro-accent-subtle)' : 'transparent',
                  color: active ? 'var(--kuro-accent-secondary)' : 'var(--kuro-text-secondary)'
                }}
              >
                {item.icon}
                <span className="text-[10px] font-bold mt-0.5 truncate">{item.label}</span>
              </button>
            );
          })}

          <button
            onClick={() => setHubOpen(true)}
            className="relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-colors min-w-[60px]"
            style={{
              backgroundColor: isSecondaryActive ? 'var(--kuro-accent-subtle)' : 'transparent',
              color: isSecondaryActive ? 'var(--kuro-accent-secondary)' : 'var(--kuro-text-secondary)'
            }}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-0.5">{strings.isEnglish ? 'More' : 'Más'}</span>
            {activeDownloadCount > 0 && (
              <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-violet-500" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Hub Sheet */}
      {hubOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end"
          onClick={() => setHubOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t p-5 space-y-4"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Bookmark className="w-4 h-4" style={{ color: 'var(--kuro-accent)' }} />
                <span className="text-sm font-extrabold">Kuro Hub</span>
              </div>
              <button
                onClick={() => setHubOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {secondaryTabs.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      setHubOpen(false);
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-2 rounded-2xl border relative"
                    style={{
                      backgroundColor: active ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-card)',
                      borderColor: active ? 'var(--kuro-accent)' : 'var(--kuro-border)',
                      color: active ? 'var(--kuro-accent-secondary)' : 'var(--kuro-text-primary)'
                    }}
                  >
                    {item.icon}
                    <span className="text-xs font-bold text-center">{item.label}</span>
                    {item.id === 'DOWNLOADS' && activeDownloadCount > 0 && (
                      <span className="font-mono-kuro absolute top-2 right-2 text-[10px] font-bold px-1.5 rounded-full bg-violet-600 text-white">
                        {activeDownloadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
