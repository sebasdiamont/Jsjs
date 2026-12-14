import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useKuroState } from './state/useKuroState';
import { KuroNavigationHub } from './components/KuroNavigationHub';
import { HeaderAndFilters } from './components/HeaderAndFilters';
import { HomeScreen } from './components/screens/HomeScreen';
import { LibraryScreen } from './components/screens/LibraryScreen';
import { WebBrowserScreen } from './components/screens/WebBrowserScreen';
import { DownloadsScreen } from './components/screens/DownloadsScreen';
import { VideosScreen } from './components/screens/VideosScreen';
import { PrivateVaultScreen } from './components/screens/PrivateVaultScreen';
import {
  CollectionsScreen,
  HistoryScreen,
  SeriesScreen,
  SettingsScreen
} from './components/screens/SecondaryScreens';
import { LibraryEnhancerModal } from './components/modals/LibraryEnhancerModal';
import {
  EditMetadataModal,
  ImportModal,
  MangaDetailsModal,
  OnboardingModal,
  UrlPipelineModal
} from './components/modals/AllModals';
import { MangaReaderScreen } from './components/readers/MangaReaderScreen';
import { BookReaderScreen } from './components/readers/BookReaderScreen';
import { VideoPlayerScreen } from './components/readers/VideoPlayerScreen';
import {
  MangaItem,
  PrivateContentType,
  PrivateVaultItemMeta,
  VideoItem,
  isBookFormat
} from './types/kuro';
import { importLocalFilesToLibrary } from './services/fileParser';
import {
  KuroBinaryDb,
  StoredVaultBlob
} from './services/storage';
import {
  createVaultCredentials,
  decryptBufferWithKey,
  encryptBufferWithKey,
  verifyAndUnlockVault
} from './services/vaultCrypto';
import { triggerFastBlobDownload } from './services/imageEnhancer';

export function App() {
  const kuro = useKuroState();

  const [importOpen, setImportOpen] = useState(false);
  const [enhancerOpen, setEnhancerOpen] = useState(false);
  const [enhancerTarget, setEnhancerTarget] = useState<MangaItem | null>(null);
  const [urlPipelineMode, setUrlPipelineMode] = useState<'manga' | 'novel' | null>(null);

  const [detailsManga, setDetailsManga] = useState<MangaItem | null>(null);
  const [editManga, setEditManga] = useState<MangaItem | null>(null);

  const [readingManga, setReadingManga] = useState<MangaItem | null>(null);
  const [playingVideo, setPlayingVideo] = useState<VideoItem | null>(null);
  const [vaultPreview, setVaultPreview] = useState<{ title: string; url: string; mime: string } | null>(null);

  const handleOpenReader = (item: MangaItem) => {
    kuro.updateManga(item.id, { lastReadDate: Date.now() });
    setReadingManga(item);
  };

  const handleImportFiles = async (files: FileList) => {
    try {
      const arr = Array.from(files);
      const added = await importLocalFilesToLibrary(arr);
      if (added.length > 0) {
        kuro.addMangas(added);
        kuro.logDiagnostic('IMPORT', `${added.length} archivo(s) importado(s)`);
        kuro.showToast(`${added.length} título(s) importado(s) a tu biblioteca.`, 'success');
      } else {
        kuro.showToast('No se encontraron páginas o texto compatibles en los archivos.', 'error');
      }
    } catch (err) {
      kuro.showToast(err instanceof Error ? err.message : 'Error al importar archivos.', 'error');
    }
  };

  const handleImportVideos = async (files: FileList, folderId: string | null) => {
    const added: VideoItem[] = [];
    for (const f of Array.from(files)) {
      const id = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await KuroBinaryDb.put(id, { kind: 'video', file: f });
      added.push({
        id,
        title: f.name.replace(/\.[^.]+$/, ''),
        originalFilename: f.name,
        folderId,
        storageMode: 'internal',
        durationMs: 0,
        fileSize: f.size,
        lastPositionMs: 0,
        addedAt: Date.now(),
        lastPlayedAt: 0
      });
    }
    if (added.length > 0) {
      kuro.setVideos((prev) => [...added, ...prev]);
      kuro.showToast(`${added.length} vídeo(s) importado(s).`, 'success');
    }
  };

  const handleAddRemoteVideo = async (title: string, url: string, folderId: string | null) => {
    try {
      const res = await fetch(`/api/web/fetch-asset?url=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const id = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await KuroBinaryDb.put(id, { kind: 'video', file: blob });
      const item: VideoItem = {
        id,
        title,
        originalFilename: `${title.replace(/[^a-zA-Z0-9._-]/g, '_')}.mp4`,
        folderId,
        storageMode: 'internal',
        durationMs: 0,
        fileSize: blob.size,
        lastPositionMs: 0,
        addedAt: Date.now(),
        lastPlayedAt: 0,
        sourceUrl: url
      };
      kuro.setVideos((prev) => [item, ...prev]);
      kuro.showToast(`Vídeo "${title}" descargado a tu videoteca.`, 'success');
    } catch {
      kuro.showToast('No se pudo descargar el vídeo desde la URL.', 'error');
    }
  };

  const handleImportToVault = async (files: FileList, folderId: string | null) => {
    if (!kuro.vaultKey) return;
    const metas: PrivateVaultItemMeta[] = [];
    for (const f of Array.from(files)) {
      const id = `vault_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const buf = await f.arrayBuffer();
      const enc = await encryptBufferWithKey(kuro.vaultKey, buf);
      await KuroBinaryDb.put(id, {
        kind: 'vault-encrypted',
        ivB64: enc.ivB64,
        ciphertext: enc.ciphertext
      });
      const ext = f.name.split('.').pop()?.toLowerCase() || 'bin';
      const contentType: PrivateContentType = f.type.startsWith('video/')
        ? 'video'
        : f.type.startsWith('image/')
          ? 'image'
          : ['cbz', 'zip'].includes(ext)
            ? 'manga'
            : ['epub', 'txt'].includes(ext)
              ? 'book'
              : 'document';
      metas.push({
        id,
        title: f.name.replace(/\.[^.]+$/, ''),
        originalFilename: f.name,
        mimeType: f.type || 'application/octet-stream',
        contentType,
        formatExt: ext,
        folderId,
        originalSizeBytes: f.size,
        pageCount: 1,
        addedAt: Date.now()
      });
    }
    if (metas.length > 0) {
      kuro.setVaultItems((prev) => [...metas, ...prev]);
      kuro.showToast(`${metas.length} archivo(s) cifrado(s) en la Bóveda.`, 'success');
    }
  };

  const handleOpenVaultItem = async (item: PrivateVaultItemMeta) => {
    if (!kuro.vaultKey) return;
    const rec = await KuroBinaryDb.get<StoredVaultBlob>(item.id);
    if (!rec || rec.kind !== 'vault-encrypted') return;
    try {
      const plain = await decryptBufferWithKey(kuro.vaultKey, rec.ivB64, rec.ciphertext);
      const blob = new Blob([plain], { type: item.mimeType || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      setVaultPreview({ title: item.title, url, mime: item.mimeType });
    } catch {
      kuro.showToast('No se pudo descifrar este archivo.', 'error');
    }
  };

  const activeDownloadCount = kuro.tasks.filter(
    (t) => t.status === 'running' || t.status === 'queued'
  ).length;

  const hasActiveFilters =
    kuro.filters.selectedFormat !== 'all' ||
    kuro.filters.selectedStatus !== 'all' ||
    kuro.filters.selectedCollectionId !== null ||
    kuro.filters.favoritesOnly ||
    kuro.filters.searchQuery.trim().length > 0;

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col md:flex-row"
      style={{ backgroundColor: 'var(--kuro-bg-base)', color: 'var(--kuro-text-primary)' }}
    >
      <KuroNavigationHub
        activeTab={kuro.activeTab}
        onSelectTab={kuro.setActiveTab}
        strings={kuro.strings}
        activeDownloadCount={activeDownloadCount}
        isVaultUnlocked={Boolean(kuro.vaultKey)}
      />

      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
        {(kuro.activeTab === 'HOME' || kuro.activeTab === 'LIBRARY') && (
          <HeaderAndFilters
            filters={kuro.filters}
            onChangeFilters={(next) => {
              kuro.setFilters(next);
              if (kuro.activeTab === 'HOME' && next.searchQuery.trim().length > 0) {
                kuro.setActiveTab('LIBRARY');
              }
            }}
            viewMode={kuro.settings.libraryViewMode}
            onChangeViewMode={kuro.setViewMode}
            sortBy={kuro.settings.sortBy}
            sortOrder={kuro.settings.sortOrder}
            onChangeSort={kuro.setSortOption}
            collections={kuro.collections}
            onOpenImport={() => setImportOpen(true)}
            strings={kuro.strings}
            totalCount={kuro.filteredMangas.length}
          />
        )}

        {kuro.activeTab === 'HOME' && (
          <HomeScreen
            mangas={kuro.mangas}
            collections={kuro.collections}
            strings={kuro.strings}
            videoCount={kuro.videos.length}
            vaultItemCount={kuro.vaultItems.length}
            onReadManga={handleOpenReader}
            onOpenDetails={setDetailsManga}
            onOpenImport={() => setImportOpen(true)}
            onOpenEnhancer={() => {
              setEnhancerTarget(null);
              setEnhancerOpen(true);
            }}
            onOpenAutoManga={() => setUrlPipelineMode('manga')}
            onSelectCollection={(colId) => {
              kuro.setFilters({ ...kuro.filters, selectedCollectionId: colId });
              kuro.setActiveTab('LIBRARY');
            }}
            onNavigateTab={kuro.setActiveTab}
          />
        )}

        {kuro.activeTab === 'LIBRARY' && (
          <LibraryScreen
            mangas={kuro.filteredMangas}
            collections={kuro.collections}
            viewMode={kuro.settings.libraryViewMode}
            activeShelf={kuro.libraryShelf}
            hasActiveFilters={hasActiveFilters}
            strings={kuro.strings}
            onChangeShelf={kuro.setLibraryShelf}
            onNavigateTab={kuro.setActiveTab}
            onClearFilters={kuro.clearFilters}
            onOpenImport={() => setImportOpen(true)}
            onOpenEnhancer={(m) => {
              setEnhancerTarget(m || null);
              setEnhancerOpen(true);
            }}
            onOpenAutoManga={() => setUrlPipelineMode('manga')}
            onOpenAutoNovel={() => setUrlPipelineMode('novel')}
            onOpenDetails={setDetailsManga}
            onRead={handleOpenReader}
            onToggleFavorite={(m) => kuro.updateManga(m.id, { isFavorite: !m.isFavorite })}
            onEdit={setEditManga}
            onDelete={(m) => {
              kuro.deleteMangas([m.id]);
              kuro.showToast(`"${m.title}" eliminado.`);
            }}
            onAddToCollection={(m) => setEditManga(m)}
            onBatchFavorite={(ids, fav) => {
              ids.forEach((id) => kuro.updateManga(id, { isFavorite: fav }));
              kuro.showToast(`${ids.length} título(s) actualizados.`, 'success');
            }}
            onBatchDelete={(ids) => {
              kuro.deleteMangas(ids);
              kuro.showToast(`${ids.length} título(s) eliminados.`);
            }}
            onBatchAddCollection={(ids, colId) => {
              ids.forEach((id) => {
                const target = kuro.mangas.find((m) => m.id === id);
                if (target && !target.collections.includes(colId)) {
                  kuro.updateManga(id, { collections: [...target.collections, colId] });
                }
              });
              kuro.showToast('Colección asignada.', 'success');
            }}
          />
        )}

        {kuro.activeTab === 'WEB' && (
          <WebBrowserScreen
            settings={kuro.settings}
            strings={kuro.strings}
            onUpdateSettings={kuro.updateSettings}
            onImportManga={(item) => kuro.addMangas([item])}
            onShowToast={kuro.showToast}
          />
        )}

        {kuro.activeTab === 'DOWNLOADS' && (
          <DownloadsScreen
            tasks={kuro.tasks}
            onPauseTask={(id) =>
              kuro.setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'paused' } : t)))
            }
            onResumeTask={(id) =>
              kuro.setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'running' } : t)))
            }
            onCancelTask={(id) =>
              kuro.setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'cancelled' } : t)))
            }
            onRemoveTask={(id) => kuro.setTasks((prev) => prev.filter((t) => t.id !== id))}
            onClearFinished={() =>
              kuro.setTasks((prev) => prev.filter((t) => t.status === 'running' || t.status === 'queued'))
            }
            onOpenCreatedItem={(mangaId) => {
              const found = kuro.mangas.find((m) => m.id === mangaId);
              if (found) handleOpenReader(found);
            }}
            onOpenAutoManga={() => setUrlPipelineMode('manga')}
            onOpenAutoNovel={() => setUrlPipelineMode('novel')}
          />
        )}

        {kuro.activeTab === 'VIDEOS' && (
          <VideosScreen
            videos={kuro.videos}
            folders={kuro.videoFolders}
            onImportVideos={handleImportVideos}
            onPlayVideo={(v) => {
              kuro.setVideos((prev) =>
                prev.map((x) => (x.id === v.id ? { ...x, lastPlayedAt: Date.now() } : x))
              );
              setPlayingVideo(v);
            }}
            onCreateFolder={(name) =>
              kuro.setVideoFolders((prev) => [
                ...prev,
                { id: `vf_${Date.now()}`, name, createdAt: Date.now() }
              ])
            }
            onDeleteFolder={(id) => kuro.setVideoFolders((prev) => prev.filter((f) => f.id !== id))}
            onDeleteVideos={async (ids) => {
              kuro.setVideos((prev) => prev.filter((v) => !ids.includes(v.id)));
              for (const id of ids) await KuroBinaryDb.remove(id);
            }}
            onAddRemoteVideo={handleAddRemoteVideo}
            onNavigateTab={kuro.setActiveTab}
            onSwitchShelf={kuro.setLibraryShelf}
          />
        )}

        {kuro.activeTab === 'PRIVATE' && (
          <PrivateVaultScreen
            isConfigured={Boolean(kuro.vaultAuth)}
            isUnlocked={Boolean(kuro.vaultKey)}
            folders={kuro.vaultFolders}
            items={kuro.vaultItems}
            onInitializePassword={async (password) => {
              const creds = await createVaultCredentials(password);
              kuro.setVaultAuth({ saltB64: creds.saltB64, verifierB64: creds.verifierB64 });
              kuro.setVaultKey(creds.key);
              kuro.showToast('Bóveda AES-256 creada y desbloqueada.', 'success');
            }}
            onUnlock={async (password) => {
              if (!kuro.vaultAuth) return false;
              const key = await verifyAndUnlockVault(password, kuro.vaultAuth);
              if (key) {
                kuro.setVaultKey(key);
                return true;
              }
              return false;
            }}
            onLock={() => kuro.setVaultKey(null)}
            onImportFiles={handleImportToVault}
            onCreateFolder={(name) =>
              kuro.setVaultFolders((prev) => [
                ...prev,
                { id: `pf_${Date.now()}`, name, createdAt: Date.now() }
              ])
            }
            onDeleteFolder={(id) => kuro.setVaultFolders((prev) => prev.filter((f) => f.id !== id))}
            onOpenVaultItem={handleOpenVaultItem}
            onDeleteVaultItem={async (id) => {
              kuro.setVaultItems((prev) => prev.filter((i) => i.id !== id));
              await KuroBinaryDb.remove(id);
            }}
            onNavigateTab={kuro.setActiveTab}
            onSwitchShelf={kuro.setLibraryShelf}
          />
        )}

        {kuro.activeTab === 'SERIES' && (
          <SeriesScreen
            series={kuro.series}
            mangas={kuro.mangas}
            strings={kuro.strings}
            onCreateSeries={(title, author) =>
              kuro.setSeries((prev) => [
                ...prev,
                {
                  id: `ser_${Date.now()}`,
                  title,
                  author,
                  description: '',
                  genre: 'General',
                  tomeIds: [],
                  sortBy: 'manual',
                  createdAt: Date.now(),
                  updatedAt: Date.now()
                }
              ])
            }
            onDeleteSeries={(id) => {
              kuro.setSeries((prev) => prev.filter((s) => s.id !== id));
              kuro.mangas.forEach((m) => {
                if (m.seriesId === id) kuro.updateManga(m.id, { seriesId: null });
              });
            }}
            onAssignMangaToSeries={(mangaId, seriesId) => kuro.updateManga(mangaId, { seriesId })}
            onReadManga={handleOpenReader}
          />
        )}

        {kuro.activeTab === 'COLLECTIONS' && (
          <CollectionsScreen
            collections={kuro.collections}
            mangas={kuro.mangas}
            strings={kuro.strings}
            onCreateCollection={(name, color) =>
              kuro.setCollections((prev) => [
                ...prev,
                {
                  id: `col_${Date.now()}`,
                  name,
                  description: 'Colección personalizada',
                  color,
                  iconName: 'Folder',
                  isPinned: false,
                  createdAt: Date.now()
                }
              ])
            }
            onDeleteCollection={(id) => kuro.setCollections((prev) => prev.filter((c) => c.id !== id))}
            onOpenCollectionInLibrary={(colId) => {
              kuro.setFilters({ ...kuro.filters, selectedCollectionId: colId });
              kuro.setActiveTab('LIBRARY');
            }}
          />
        )}

        {kuro.activeTab === 'HISTORY' && (
          <HistoryScreen
            mangas={kuro.mangas}
            strings={kuro.strings}
            onReadManga={handleOpenReader}
          />
        )}

        {kuro.activeTab === 'SETTINGS' && (
          <SettingsScreen
            settings={kuro.settings}
            mangas={kuro.mangas}
            diagnostics={kuro.diagnostics}
            onUpdateSettings={kuro.updateSettings}
            onExportBackup={() => {
              const payload = {
                version: 2,
                exportedAt: Date.now(),
                settings: kuro.settings,
                mangas: kuro.mangas,
                series: kuro.series,
                collections: kuro.collections,
                bookmarks: kuro.bookmarks
              };
              triggerFastBlobDownload(
                new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
                `kuro_backup_${new Date().toISOString().slice(0, 10)}.json`
              );
              kuro.showToast('Copia de seguridad exportada.', 'success');
            }}
            onRestoreBackup={async (file) => {
              try {
                const json = JSON.parse(await file.text());
                if (json.settings) kuro.updateSettings(json.settings);
                if (Array.isArray(json.collections)) kuro.setCollections(json.collections);
                if (Array.isArray(json.series)) kuro.setSeries(json.series);
                kuro.showToast('Preferencias y colecciones restauradas.', 'success');
              } catch {
                kuro.showToast('Archivo de respaldo inválido.', 'error');
              }
            }}
            onResetAll={kuro.resetAllData}
            onOpenOnboarding={() => kuro.updateSettings({ onboardingCompleted: false })}
          />
        )}

        {/* Toast Notification */}
        {kuro.toast && (
          <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl border shadow-2xl text-xs font-bold flex items-center gap-2 bg-zinc-900 text-white border-white/15">
            <span>{kuro.toast.message}</span>
          </div>
        )}
      </main>

      {/* Modals */}
      <ImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImportFiles={handleImportFiles}
      />

      <LibraryEnhancerModal
        isOpen={enhancerOpen}
        onClose={() => {
          setEnhancerOpen(false);
          setEnhancerTarget(null);
        }}
        mangas={kuro.mangas}
        initialManga={enhancerTarget}
        onSaveEnhancedMangaToLibrary={(item) => {
          kuro.addMangas([item]);
          kuro.showToast(`"${item.title}" guardado en tu biblioteca.`, 'success');
        }}
        onLogDiagnostic={(op, msg) => kuro.logDiagnostic(op, msg)}
      />

      <MangaDetailsModal
        manga={detailsManga}
        collections={kuro.collections}
        onClose={() => setDetailsManga(null)}
        onRead={handleOpenReader}
        onToggleFavorite={(m) => kuro.updateManga(m.id, { isFavorite: !m.isFavorite })}
        onEnhance={(m) => {
          setEnhancerTarget(m);
          setEnhancerOpen(true);
        }}
        onEdit={setEditManga}
        onDelete={(m) => {
          kuro.deleteMangas([m.id]);
          kuro.showToast(`"${m.title}" eliminado.`);
        }}
      />

      <EditMetadataModal
        manga={editManga}
        collections={kuro.collections}
        onClose={() => setEditManga(null)}
        onSave={kuro.updateManga}
      />

      <UrlPipelineModal
        mode={urlPipelineMode}
        onClose={() => setUrlPipelineMode(null)}
        onCreateMangaItem={(item) => kuro.addMangas([item])}
        onShowToast={kuro.showToast}
      />

      <OnboardingModal
        isOpen={!kuro.settings.onboardingCompleted}
        onComplete={() => kuro.updateSettings({ onboardingCompleted: true })}
      />

      {/* Fullscreen Readers */}
      {readingManga && !isBookFormat(readingManga.format) && readingManga.format !== 'pdf' && (
        <MangaReaderScreen
          manga={readingManga}
          settings={kuro.settings.readerSettings}
          bookmarks={kuro.bookmarks}
          onClose={() => setReadingManga(null)}
          onUpdateProgress={(page, dir) =>
            kuro.updateManga(readingManga.id, {
              currentPage: page,
              lastReadDate: Date.now(),
              ...(dir ? { readingDirection: dir } : {}),
              ...(page >= readingManga.pageCount ? { status: 'completed' } : {})
            })
          }
          onUpdateReaderSettings={(patch) =>
            kuro.updateSettings({ readerSettings: { ...kuro.settings.readerSettings, ...patch } })
          }
          onToggleBookmark={(page) => {
            const exists = kuro.bookmarks.find((b) => b.mangaId === readingManga.id && b.pageNumber === page);
            if (exists) {
              kuro.setBookmarks((prev) => prev.filter((b) => b.id !== exists.id));
            } else {
              kuro.setBookmarks((prev) => [
                ...prev,
                { id: `bm_${Date.now()}`, mangaId: readingManga.id, pageNumber: page, createdAt: Date.now() }
              ]);
            }
          }}
          onOpenEnhancer={(m) => {
            setReadingManga(null);
            setEnhancerTarget(m);
            setEnhancerOpen(true);
          }}
        />
      )}

      {readingManga && (isBookFormat(readingManga.format) || readingManga.format === 'pdf') && (
        <BookReaderScreen
          book={readingManga}
          settings={kuro.settings.readerSettings}
          onClose={() => setReadingManga(null)}
          onUpdateProgress={(chap) =>
            kuro.updateManga(readingManga.id, {
              currentPage: chap,
              lastReadDate: Date.now()
            })
          }
          onUpdateReaderSettings={(patch) =>
            kuro.updateSettings({ readerSettings: { ...kuro.settings.readerSettings, ...patch } })
          }
        />
      )}

      {playingVideo && (
        <VideoPlayerScreen
          video={playingVideo}
          onClose={() => setPlayingVideo(null)}
          onSavePosition={(pos, dur) =>
            kuro.setVideos((prev) =>
              prev.map((v) =>
                v.id === playingVideo.id ? { ...v, lastPositionMs: pos, durationMs: dur || v.durationMs } : v
              )
            )
          }
        />
      )}

      {/* Decrypted Private Vault Preview Modal */}
      {vaultPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col"
          onClick={() => {
            URL.revokeObjectURL(vaultPreview.url);
            setVaultPreview(null);
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 text-white">
            <span className="text-sm font-bold truncate">{vaultPreview.title} (Descifrado temporal)</span>
            <button
              onClick={() => {
                URL.revokeObjectURL(vaultPreview.url);
                setVaultPreview(null);
              }}
              className="p-2 rounded-xl hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center p-4 overflow-auto" onClick={(e) => e.stopPropagation()}>
            {vaultPreview.mime.startsWith('image/') ? (
              <img src={vaultPreview.url} alt={vaultPreview.title} className="max-w-full max-h-full object-contain" />
            ) : vaultPreview.mime.startsWith('video/') ? (
              <video src={vaultPreview.url} controls autoPlay className="max-w-full max-h-full" />
            ) : (
              <iframe src={vaultPreview.url} title={vaultPreview.title} className="w-full h-full bg-white rounded-xl" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
