import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  Camera,
  ExternalLink,
  Globe,
  History,
  Home,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Star,
  X
} from 'lucide-react';
import { AppSettings, MangaItem, WebBookmark, WebTabState } from '../../types/kuro';
import { KuroStrings } from '../../theme/strings';
import { buildFastCbzArchive, buildSimpleEpubBlob, generateCoverThumbnail } from '../../services/fileParser';
import { KuroBinaryDb } from '../../services/storage';

interface BlockedLogItem {
  host: string;
  reason: string;
  time: number;
}

interface ScannedWebImage {
  id: string;
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

interface WebBrowserScreenProps {
  settings: AppSettings;
  strings: KuroStrings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportManga: (item: MangaItem) => void;
  onShowToast: (msg: string, kind?: 'info' | 'success' | 'error') => void;
}

export const WebBrowserScreen: React.FC<WebBrowserScreenProps> = ({
  settings,
  strings,
  onUpdateSettings,
  onImportManga,
  onShowToast
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const tabs = settings.savedWebTabs.length > 0
    ? settings.savedWebTabs
    : [{ id: 'tab_main', title: 'Inicio', url: null, scrollY: 0, isTranslated: false }];
  const activeTab = tabs.find((t) => t.id === settings.activeWebTabId) || tabs[0];

  const [omnibox, setOmnibox] = useState(activeTab.url || '');
  const [isLoading, setIsLoading] = useState(false);
  const [allowOnceHost, setAllowOnceHost] = useState<string>('');
  const [blockedSiteBanner, setBlockedSiteBanner] = useState<{ host: string; reason: string; url: string } | null>(null);

  // AdGuard Session Protection Telemetry
  const [blockedCount, setBlockedCount] = useState<number>(0);
  const [blockedLog, setBlockedLog] = useState<BlockedLogItem[]>([]);
  const [showAdGuardSheet, setShowAdGuardSheet] = useState(false);

  // Bookmarks / History Drawer
  const [showDrawer, setShowDrawer] = useState<'bookmarks' | 'history' | null>(null);

  // Page Image Capture / Novel Capture
  const [capturedImages, setCapturedImages] = useState<ScannedWebImage[] | null>(null);
  const [selectedCaptureUrls, setSelectedCaptureUrls] = useState<string[]>([]);
  const [captureTitle, setCaptureTitle] = useState('');
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    setOmnibox(activeTab.url || '');
    setBlockedSiteBanner(null);
  }, [activeTab.id, activeTab.url]);

  // Listen to messages from the proxied & sanitized iframe
  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || data.source !== 'kuro-frame') return;

      if (data.type === 'adguard-blocked') {
        const host = String(data.host || 'ad');
        const reason = String(data.reason || 'Anuncio/popunder bloqueado');
        setBlockedCount((c) => c + 1);
        setBlockedLog((prev) => [{ host, reason, time: Date.now() }, ...prev.slice(0, 49)]);
      } else if (data.type === 'navigate' && data.url) {
        navigateToUrl(String(data.url));
      } else if (data.type === 'scan-images-result') {
        const imgs = Array.isArray(data.images) ? (data.images as ScannedWebImage[]) : [];
        const filtered = imgs.filter((im) => !im.width || im.width >= 150);
        setCapturedImages(filtered.length > 0 ? filtered : imgs);
        setSelectedCaptureUrls((filtered.length > 0 ? filtered : imgs).map((i) => i.url));
        setCaptureTitle(String(data.title || activeTab.title || 'Capítulo Web'));
        setIsCapturing(false);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [activeTab.title]);

  const updateTab = (tabId: string, patch: Partial<WebTabState>) => {
    const nextTabs = tabs.map((t) => (t.id === tabId ? { ...t, ...patch } : t));
    onUpdateSettings({ savedWebTabs: nextTabs });
  };

  function resolveInputToUrl(input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(trimmed)) return `https://${trimmed}`;
    const q = encodeURIComponent(trimmed);
    return settings.webSearchEngine === 'google'
      ? `https://www.google.com/search?q=${q}`
      : `https://html.duckduckgo.com/html/?q=${q}`;
  }

  async function navigateToUrl(rawInput: string, bypassHost?: string) {
    const targetUrl = resolveInputToUrl(rawInput);
    if (!targetUrl) {
      updateTab(activeTab.id, { url: null, title: 'Inicio' });
      return;
    }
    setIsLoading(true);
    setBlockedSiteBanner(null);

    // Pre-check domain synchronously with AdGuard DoH + local blocklist
    if (settings.adGuardDnsEnabled) {
      try {
        const chkUrl = `/api/adguard/check?url=${encodeURIComponent(targetUrl)}&enabled=1${
          bypassHost ? `&allowOnceHost=${encodeURIComponent(bypassHost)}` : ''
        }`;
        const res = await fetch(chkUrl);
        if (res.ok) {
          const chk = (await res.json()) as { blocked: boolean; host: string; reason: string };
          if (chk.blocked) {
            setBlockedCount((c) => c + 1);
            setBlockedLog((prev) => [{ host: chk.host, reason: chk.reason, time: Date.now() }, ...prev.slice(0, 49)]);
            setBlockedSiteBanner({ host: chk.host, reason: chk.reason, url: targetUrl });
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // continue to frame load
      }
    }

    let hostTitle = targetUrl;
    try {
      hostTitle = new URL(targetUrl).hostname;
    } catch {
      // ignore
    }

    updateTab(activeTab.id, { url: targetUrl, title: hostTitle });
    setOmnibox(targetUrl);

    const histEntry = {
      id: `h_${Date.now()}`,
      title: hostTitle,
      url: targetUrl,
      visitedAt: Date.now()
    };
    onUpdateSettings({
      webHistory: [histEntry, ...settings.webHistory.filter((h) => h.url !== targetUrl)].slice(0, 100)
    });
  }

  const proxyFrameSrc = useMemo(() => {
    if (!activeTab.url) return '';
    return `/api/web/frame?url=${encodeURIComponent(activeTab.url)}&adguard=${
      settings.adGuardDnsEnabled ? '1' : '0'
    }&blockPopups=${settings.adGuardBlockPopups ? '1' : '0'}${
      allowOnceHost ? `&allowOnceHost=${encodeURIComponent(allowOnceHost)}` : ''
    }`;
  }, [activeTab.url, settings.adGuardDnsEnabled, settings.adGuardBlockPopups, allowOnceHost]);

  const handleScanPageImages = async () => {
    if (!activeTab.url) return;
    setIsCapturing(true);
    // Ask iframe first; also fallback to /api/web/extract if iframe doesn't respond in 1s
    let responded = false;
    try {
      iframeRef.current?.contentWindow?.postMessage({ target: 'kuro-frame', type: 'scan-images' }, '*');
    } catch {
      // fallback
    }

    try {
      const res = await fetch('/api/web/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: activeTab.url,
          mode: 'manga',
          adGuardEnabled: settings.adGuardDnsEnabled
        })
      });
      if (res.ok) {
        const data = (await res.json()) as {
          title?: string;
          images?: Array<{ id: string; url: string; alt?: string }>;
        };
        if (!responded && Array.isArray(data.images)) {
          responded = true;
          setCapturedImages(data.images);
          setSelectedCaptureUrls(data.images.map((i) => i.url));
          setCaptureTitle(data.title || activeTab.title || 'Capítulo Web');
        }
      }
    } catch {
      onShowToast('No se pudieron analizar las imágenes de esta página.', 'error');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleExtractNovelFromPage = async () => {
    if (!activeTab.url) return;
    setIsCapturing(true);
    try {
      const res = await fetch('/api/web/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: activeTab.url, mode: 'novel', adGuardEnabled: settings.adGuardDnsEnabled })
      });
      if (!res.ok) throw new Error('Error extrayendo texto');
      const data = (await res.json()) as { title?: string; author?: string; paragraphs?: string[] };
      if (!data.paragraphs || data.paragraphs.length === 0) {
        onShowToast('No se detectaron párrafos de novela en esta página.', 'error');
        return;
      }
      const title = data.title || 'Novela Web';
      const author = data.author || 'Web';
      const epubBlob = await buildSimpleEpubBlob({
        title,
        author,
        chapters: [{ title, paragraphs: data.paragraphs }]
      });
      const id = `novel_${Date.now()}`;
      await KuroBinaryDb.put(id, {
        kind: 'book-chapters',
        chapters: [
          {
            title,
            html: data.paragraphs.map((p) => `<p>${p.replace(/</g, '&lt;')}</p>`).join(''),
            text: data.paragraphs.join('\n\n')
          }
        ],
        rawFile: epubBlob
      });
      onImportManga({
        id,
        title,
        originalFilename: `${title.replace(/[^a-zA-Z0-9._-]/g, '_')}.epub`,
        author,
        description: `Novela capturada desde ${activeTab.url}`,
        format: 'epub',
        coverPath: '',
        pageCount: 1,
        currentPage: 1,
        scrollPosition: 0,
        lastReadDate: 0,
        addedDate: Date.now(),
        status: 'reading',
        collections: [],
        tags: ['Web', 'EPUB'],
        genre: 'Novela',
        readingDirection: 'ltr',
        fileSize: epubBlob.size,
        isFavorite: false,
        chapters: [{ id: `${id}_ch1`, mangaId: id, title, chapterNumber: 1, pageCount: 1, currentPage: 1, isRead: false }],
        storageType: 'internal',
        isAvailable: true,
        language: 'es'
      });
      onShowToast(`Novela "${title}" guardada en tu biblioteca.`, 'success');
    } catch {
      onShowToast('No se pudo extraer la novela de esta URL.', 'error');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSaveCapturedImagesToCbz = async () => {
    if (!selectedCaptureUrls.length) return;
    setIsCapturing(true);
    try {
      const blobs: Blob[] = [];
      for (const u of selectedCaptureUrls) {
        const res = await fetch(
          `/api/web/fetch-asset?url=${encodeURIComponent(u)}&referer=${encodeURIComponent(activeTab.url || '')}`
        );
        if (res.ok) {
          const b = await res.blob();
          if (b.size > 1500) blobs.push(b);
        }
      }
      if (blobs.length === 0) {
        onShowToast('No se pudieron descargar imágenes válidas.', 'error');
        return;
      }
      const id = `web_cbz_${Date.now()}`;
      const cover = await generateCoverThumbnail(blobs[0]);
      const cbzBytes = await buildFastCbzArchive(blobs.map((blob) => ({ blob })));
      await KuroBinaryDb.put(id, { kind: 'manga-pages', pages: blobs });

      onImportManga({
        id,
        title: captureTitle || 'Capítulo Web',
        originalFilename: `${(captureTitle || 'capitulo').replace(/[^a-zA-Z0-9._-]/g, '_')}.cbz`,
        author: activeTab.title || 'Web',
        description: `Capturado desde ${activeTab.url} (${blobs.length} páginas)`,
        format: 'cbz',
        coverPath: cover,
        pageCount: blobs.length,
        currentPage: 1,
        scrollPosition: 0,
        lastReadDate: 0,
        addedDate: Date.now(),
        status: 'reading',
        collections: ['manga'],
        tags: ['Web', 'CBZ'],
        genre: 'Manga',
        readingDirection: 'webtoon',
        fileSize: cbzBytes.byteLength,
        isFavorite: false,
        chapters: [
          {
            id: `${id}_ch1`,
            mangaId: id,
            title: captureTitle || 'Capítulo 1',
            chapterNumber: 1,
            pageCount: blobs.length,
            currentPage: 1,
            isRead: false
          }
        ],
        storageType: 'internal',
        isAvailable: true,
        language: 'es'
      });

      setCapturedImages(null);
      onShowToast(`Capítulo "${captureTitle}" (${blobs.length} págs) guardado en la biblioteca.`, 'success');
    } finally {
      setIsCapturing(false);
    }
  };

  const addNewTab = () => {
    const newTab: WebTabState = {
      id: `tab_${Date.now()}`,
      title: 'Nueva pestaña',
      url: null,
      scrollY: 0,
      isTranslated: false
    };
    onUpdateSettings({
      savedWebTabs: [...tabs, newTab],
      activeWebTabId: newTab.id
    });
  };

  const closeTab = (tabId: string) => {
    if (tabs.length <= 1) {
      updateTab(tabId, { url: null, title: 'Inicio' });
      return;
    }
    const next = tabs.filter((t) => t.id !== tabId);
    onUpdateSettings({
      savedWebTabs: next,
      activeWebTabId: activeTab.id === tabId ? next[0].id : activeTab.id
    });
  };

  const isBookmarked = activeTab.url && settings.webBookmarks.some((b) => b.url === activeTab.url);

  const toggleBookmark = () => {
    if (!activeTab.url) return;
    if (isBookmarked) {
      onUpdateSettings({
        webBookmarks: settings.webBookmarks.filter((b) => b.url !== activeTab.url)
      });
    } else {
      const bm: WebBookmark = {
        id: `bm_${Date.now()}`,
        title: activeTab.title || activeTab.url,
        url: activeTab.url,
        folder: 'Guardados'
      };
      onUpdateSettings({ webBookmarks: [bm, ...settings.webBookmarks] });
      onShowToast('Marcador guardado.', 'success');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden pb-20 md:pb-0">
      {/* Tabs Strip */}
      <div
        className="flex items-center gap-1.5 px-3 py-1.5 border-b overflow-x-auto"
        style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
      >
        {tabs.map((t) => {
          const isAct = t.id === activeTab.id;
          return (
            <div
              key={t.id}
              onClick={() => onUpdateSettings({ activeWebTabId: t.id })}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer max-w-[170px] border shrink-0"
              style={{
                backgroundColor: isAct ? 'var(--kuro-bg-elevated)' : 'transparent',
                borderColor: isAct ? 'var(--kuro-accent)' : 'transparent',
                color: isAct ? 'var(--kuro-text-primary)' : 'var(--kuro-text-secondary)'
              }}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(t.id);
                }}
                className="p-0.5 rounded hover:bg-white/10"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
        <button
          onClick={addNewTab}
          className="p-1.5 rounded-xl hover:bg-white/10 shrink-0"
          title="Nueva pestaña"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Omnibox + AdGuard Pill Bar */}
      <div
        className="flex flex-wrap items-center gap-2 px-3 py-2 border-b"
        style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
      >
        <div className="flex items-center gap-1">
          <button
            onClick={() => updateTab(activeTab.id, { url: null, title: 'Inicio' })}
            className="p-2 rounded-xl hover:bg-white/10"
            title="Inicio Web"
          >
            <Home className="w-4 h-4" />
          </button>
          <button
            onClick={() => activeTab.url && navigateToUrl(activeTab.url)}
            disabled={!activeTab.url}
            className="p-2 rounded-xl hover:bg-white/10 disabled:opacity-35"
            title="Recargar"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateToUrl(omnibox);
          }}
          className="flex-1 min-w-[200px] flex items-center gap-2 px-3 py-2 rounded-xl border"
          style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
        >
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kuro-text-muted)' }} />
          <input
            type="text"
            value={omnibox}
            onChange={(e) => setOmnibox(e.target.value)}
            placeholder={strings.webSearchPlaceholder}
            className="w-full bg-transparent outline-none text-xs sm:text-sm"
          />
          {activeTab.url && (
            <button type="button" onClick={toggleBookmark} className="p-0.5">
              <Star className={`w-4 h-4 ${isBookmarked ? 'fill-amber-400 text-amber-400' : 'text-zinc-500'}`} />
            </button>
          )}
        </form>

        {/* Live AdGuard Shield Pill */}
        <button
          onClick={() => setShowAdGuardSheet(true)}
          className="px-3 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 transition-colors"
          style={{
            backgroundColor: settings.adGuardDnsEnabled ? 'rgba(16, 185, 129, 0.16)' : 'rgba(244, 63, 94, 0.16)',
            borderColor: settings.adGuardDnsEnabled ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.45)',
            color: settings.adGuardDnsEnabled ? '#34D399' : '#FB7185'
          }}
        >
          {settings.adGuardDnsEnabled ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
          <span>{settings.adGuardDnsEnabled ? strings.adGuardOn : strings.adGuardOff}</span>
          {blockedCount > 0 && (
            <span className="font-mono-kuro px-1.5 py-0.5 rounded-md bg-black/40 text-[10px]">
              {blockedCount}
            </span>
          )}
        </button>

        {/* Capture / Bookmarks / History Actions */}
        <div className="flex items-center gap-1">
          {activeTab.url && (
            <>
              <button
                onClick={handleScanPageImages}
                disabled={isCapturing}
                className="px-3 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--kuro-accent)' }}
              >
                {isCapturing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Capturar Manga</span>
              </button>
              <button
                onClick={handleExtractNovelFromPage}
                disabled={isCapturing}
                className="px-2.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1 hover:bg-white/5"
                style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-elevated)' }}
                title="Extraer novela como EPUB"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              </button>
            </>
          )}
          <button
            onClick={() => setShowDrawer(showDrawer === 'bookmarks' ? null : 'bookmarks')}
            className="p-2 rounded-xl border hover:bg-white/5"
            style={{ borderColor: 'var(--kuro-border)' }}
            title="Marcadores"
          >
            <Bookmark className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowDrawer(showDrawer === 'history' ? null : 'history')}
            className="p-2 rounded-xl border hover:bg-white/5"
            style={{ borderColor: 'var(--kuro-border)' }}
            title="Historial web"
          >
            <History className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Web Content Area */}
      <div className="relative flex-1 overflow-hidden">
        {blockedSiteBanner ? (
          <div className="h-full flex items-center justify-center p-6">
            <div
              className="max-w-md w-full rounded-3xl border p-6 text-center space-y-4"
              style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'rgba(244,63,94,0.4)' }}
            >
              <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-rose-500/15 text-rose-400">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-extrabold">{strings.adGuardSiteBlockedTitle}</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--kuro-text-secondary)' }}>
                <strong>{blockedSiteBanner.host}</strong> — {blockedSiteBanner.reason}
              </p>
              <div className="flex flex-wrap gap-2 justify-center pt-1">
                <button
                  onClick={() => {
                    setBlockedSiteBanner(null);
                    updateTab(activeTab.id, { url: null, title: 'Inicio' });
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--kuro-accent)' }}
                >
                  Volver a lugar seguro
                </button>
                <button
                  onClick={() => {
                    const host = blockedSiteBanner.host;
                    const url = blockedSiteBanner.url;
                    setAllowOnceHost(host);
                    navigateToUrl(url, host);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold border hover:bg-white/5"
                  style={{ borderColor: 'var(--kuro-border)' }}
                >
                  Permitir una vez
                </button>
              </div>
            </div>
          </div>
        ) : !activeTab.url ? (
          /* Web Start Page */
          <div className="h-full overflow-y-auto p-5 sm:p-8">
            <div className="max-w-3xl mx-auto space-y-6">
              <div
                className="rounded-3xl border p-6 space-y-3"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono-kuro font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  ADGUARD DNS + ESCUDO ANTI-POPUPS ACTIVO
                </div>
                <h2 className="text-xl font-extrabold">{strings.webStartTitle}</h2>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--kuro-text-secondary)' }}>
                  {strings.webStartSubtitle}
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-mono-kuro uppercase tracking-wider" style={{ color: 'var(--kuro-text-muted)' }}>
                  {strings.webBookmarksTitle}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {settings.webBookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      onClick={() => navigateToUrl(bm.url)}
                      className="p-3.5 rounded-2xl border text-left hover:border-violet-500/50 transition-colors flex items-center justify-between gap-2"
                      style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{bm.title}</p>
                        <p className="text-[11px] truncate" style={{ color: 'var(--kuro-text-muted)' }}>
                          {bm.folder}
                        </p>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={proxyFrameSrc}
            src={proxyFrameSrc}
            title={activeTab.title}
            onLoad={() => setIsLoading(false)}
            sandbox="allow-scripts allow-forms allow-same-origin"
            className="w-full h-full border-0 bg-white"
          />
        )}

        {/* Bookmarks / History Side Panel */}
        {showDrawer && (
          <div
            className="absolute top-0 right-0 bottom-0 w-72 sm:w-80 border-l shadow-2xl p-4 overflow-y-auto z-20 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                {showDrawer === 'bookmarks' ? 'Marcadores' : 'Historial reciente'}
              </h3>
              <button onClick={() => setShowDrawer(null)} className="p-1 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            {showDrawer === 'bookmarks' ? (
              <div className="space-y-1.5">
                {settings.webBookmarks.map((bm) => (
                  <button
                    key={bm.id}
                    onClick={() => {
                      setShowDrawer(null);
                      navigateToUrl(bm.url);
                    }}
                    className="w-full text-left p-2.5 rounded-xl border hover:bg-white/5"
                    style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-card)' }}
                  >
                    <p className="text-xs font-bold truncate">{bm.title}</p>
                    <p className="text-[10px] truncate" style={{ color: 'var(--kuro-text-muted)' }}>
                      {bm.url}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                {settings.webHistory.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--kuro-text-muted)' }}>
                    Sin historial todavía.
                  </p>
                ) : (
                  settings.webHistory.map((h) => (
                    <button
                      key={h.id}
                      onClick={() => {
                        setShowDrawer(null);
                        navigateToUrl(h.url);
                      }}
                      className="w-full text-left p-2.5 rounded-xl border hover:bg-white/5"
                      style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-card)' }}
                    >
                      <p className="text-xs font-bold truncate">{h.title}</p>
                      <p className="text-[10px] truncate" style={{ color: 'var(--kuro-text-muted)' }}>
                        {h.url}
                      </p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* AdGuard Shield Inspector Modal */}
      {showAdGuardSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAdGuardSheet(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border p-5 space-y-4 max-h-[85vh] flex flex-col"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-extrabold">{strings.adGuardTitle}</h3>
                  <p className="text-[11px]" style={{ color: 'var(--kuro-text-secondary)' }}>
                    DoH + Lista de +250 redes + Escudo Pop-up
                  </p>
                </div>
              </div>
              <button onClick={() => setShowAdGuardSheet(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <label
                className="flex items-center justify-between p-3 rounded-2xl border cursor-pointer"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <span className="text-xs font-bold">Protección AdGuard DNS</span>
                <input
                  type="checkbox"
                  checked={settings.adGuardDnsEnabled}
                  onChange={(e) => onUpdateSettings({ adGuardDnsEnabled: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>

              <label
                className="flex items-center justify-between p-3 rounded-2xl border cursor-pointer"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <span className="text-xs font-bold">{strings.adGuardBlockPopups}</span>
                <input
                  type="checkbox"
                  checked={settings.adGuardBlockPopups}
                  onChange={(e) => onUpdateSettings({ adGuardBlockPopups: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-kuro">
                <span style={{ color: 'var(--kuro-text-muted)' }}>
                  {strings.adGuardBlockedSession}: {blockedCount}
                </span>
                {blockedLog.length > 0 && (
                  <button
                    onClick={() => {
                      setBlockedLog([]);
                      setBlockedCount(0);
                    }}
                    className="text-rose-400 hover:underline"
                  >
                    Limpiar
                  </button>
                )}
              </div>
              {blockedLog.length === 0 ? (
                <p className="text-xs py-4 text-center" style={{ color: 'var(--kuro-text-muted)' }}>
                  Ningún anuncio o popunder bloqueado todavía en esta sesión.
                </p>
              ) : (
                blockedLog.map((b, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl border text-xs"
                    style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                  >
                    <p className="font-mono-kuro font-bold text-rose-300 truncate">{b.host}</p>
                    <p className="text-[11px]" style={{ color: 'var(--kuro-text-secondary)' }}>
                      {b.reason}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Web Capture Review Modal */}
      {capturedImages && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setCapturedImages(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl border overflow-hidden"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--kuro-border)' }}>
              <div>
                <h3 className="text-sm font-extrabold">Capturar páginas detectadas ({selectedCaptureUrls.length}/{capturedImages.length})</h3>
                <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
                  Selecciona las imágenes que deseas empaquetar en un CBZ directo a tu biblioteca.
                </p>
              </div>
              <button onClick={() => setCapturedImages(null)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              <input
                type="text"
                value={captureTitle}
                onChange={(e) => setCaptureTitle(e.target.value)}
                placeholder="Título del capítulo"
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-semibold outline-none"
                style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
              />
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {capturedImages.map((img) => {
                  const sel = selectedCaptureUrls.includes(img.url);
                  return (
                    <div
                      key={img.id}
                      onClick={() =>
                        setSelectedCaptureUrls((prev) =>
                          prev.includes(img.url) ? prev.filter((u) => u !== img.url) : [...prev, img.url]
                        )
                      }
                      className={`relative aspect-[2/3] rounded-xl overflow-hidden border-2 cursor-pointer ${
                        sel ? 'border-violet-500' : 'border-transparent opacity-45'
                      }`}
                    >
                      <img
                        src={`/api/web/fetch-asset?url=${encodeURIComponent(img.url)}&referer=${encodeURIComponent(activeTab.url || '')}`}
                        alt={img.alt || 'page'}
                        className="w-full h-full object-cover bg-zinc-900"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3 border-t flex items-center justify-end gap-2" style={{ borderColor: 'var(--kuro-border)' }}>
              <button
                onClick={() => setCapturedImages(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold border"
                style={{ borderColor: 'var(--kuro-border)' }}
              >
                Cancelar
              </button>
              <button
                disabled={isCapturing || selectedCaptureUrls.length === 0}
                onClick={handleSaveCapturedImagesToCbz}
                className="px-4 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--kuro-accent)' }}
              >
                {isCapturing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Guardar CBZ ({selectedCaptureUrls.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
