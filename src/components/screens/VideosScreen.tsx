import React, { useRef, useState } from 'react';
import {
  Download,
  Film,
  FolderPlus,
  Loader2,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { NavTab, VideoFolder, VideoItem } from '../../types/kuro';
import { KuroBinaryDb, StoredVideoContent } from '../../services/storage';
import { triggerFastBlobDownload } from '../../services/imageEnhancer';
import { LibrarySectionSwitcherStrip } from './LibraryScreen';

interface VideosScreenProps {
  videos: VideoItem[];
  folders: VideoFolder[];
  onImportVideos: (files: FileList, folderId: string | null) => Promise<void>;
  onPlayVideo: (v: VideoItem) => void;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (id: string) => void;
  onDeleteVideos: (ids: string[]) => void;
  onAddRemoteVideo: (title: string, url: string, folderId: string | null) => Promise<void>;
  onNavigateTab: (t: NavTab) => void;
  onSwitchShelf: (shelf: 'all' | 'manga' | 'books') => void;
}

export const VideosScreen: React.FC<VideosScreenProps> = ({
  videos,
  folders,
  onImportVideos,
  onPlayVideo,
  onCreateFolder,
  onDeleteFolder,
  onDeleteVideos,
  onAddRemoteVideo,
  onNavigateTab,
  onSwitchShelf
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [remoteUrl, setRemoteUrl] = useState('');
  const [remoteTitle, setRemoteTitle] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const filtered = videos.filter((v) => {
    if (selectedFolderId && v.folderId !== selectedFolderId) return false;
    if (searchQuery.trim() && !v.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleExportVideo = async (v: VideoItem) => {
    const rec = await KuroBinaryDb.get<StoredVideoContent>(v.id);
    if (rec?.kind === 'video') {
      triggerFastBlobDownload(rec.file, v.originalFilename || `${v.title}.mp4`);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto pb-24">
      <LibrarySectionSwitcherStrip
        activeSection="videos"
        onSelectSection={(sec) => {
          if (sec === 'private') onNavigateTab('PRIVATE');
          else if (sec === 'videos') return;
          else {
            onSwitchShelf(sec);
            onNavigateTab('LIBRARY');
          }
        }}
      />

      <div className="px-4 py-3 max-w-6xl mx-auto space-y-4">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="video/*"
          className="hidden"
          onChange={async (e) => {
            if (e.target.files?.length) {
              setIsBusy(true);
              await onImportVideos(e.target.files, selectedFolderId);
              setIsBusy(false);
              e.currentTarget.value = '';
            }
          }}
        />

        {/* Top Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex-1 min-w-[200px] flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border"
            style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
          >
            <Search className="w-4 h-4 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar vídeos..."
              className="w-full bg-transparent outline-none text-sm"
            />
          </div>

          <button
            onClick={() => fileRef.current?.click()}
            disabled={isBusy}
            className="px-3.5 py-2.5 rounded-2xl text-xs font-extrabold text-white flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Importar vídeos
          </button>

          <button
            onClick={() => setUrlModalOpen(true)}
            className="px-3.5 py-2.5 rounded-2xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <Plus className="w-4 h-4" /> Vídeo por URL
          </button>

          <button
            onClick={() => setNewFolderOpen(true)}
            className="p-2.5 rounded-2xl border hover:bg-white/5"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
            title="Nueva carpeta"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>

        {/* Folder Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedFolderId(null)}
            className="px-3 py-1.5 rounded-full text-xs font-bold border shrink-0"
            style={{
              backgroundColor: selectedFolderId === null ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-card)',
              borderColor: selectedFolderId === null ? 'var(--kuro-accent)' : 'var(--kuro-border)'
            }}
          >
            Todos ({videos.length})
          </button>
          {folders.map((f) => (
            <div key={f.id} className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setSelectedFolderId(f.id)}
                className="px-3 py-1.5 rounded-full text-xs font-bold border"
                style={{
                  backgroundColor: selectedFolderId === f.id ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-card)',
                  borderColor: selectedFolderId === f.id ? 'var(--kuro-accent)' : 'var(--kuro-border)'
                }}
              >
                {f.name}
              </button>
              <button
                onClick={() => onDeleteFolder(f.id)}
                className="p-1 rounded-full hover:bg-rose-500/20 text-rose-400"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div
            className="rounded-3xl border p-10 text-center space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <Film className="w-10 h-10 mx-auto text-sky-400 opacity-80" />
            <h3 className="text-base font-extrabold">Tu videoteca está vacía</h3>
            <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--kuro-text-secondary)' }}>
              Importa archivos MP4 / WebM / MKV locales o descarga vídeos directos desde URL.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((v) => (
              <div
                key={v.id}
                onClick={() => onPlayVideo(v)}
                className="rounded-2xl border overflow-hidden cursor-pointer hover:border-violet-500/50 transition-colors"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <div className="aspect-video bg-zinc-950 relative flex items-center justify-center">
                  <Film className="w-10 h-10 text-violet-400/70" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="w-11 h-11 rounded-full bg-violet-600/90 text-white flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                  <span className="font-mono-kuro absolute bottom-2 right-2 text-[10px] px-2 py-0.5 rounded bg-black/75 text-white">
                    {(v.fileSize / (1024 * 1024)).toFixed(1)} MB
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold truncate">{v.title}</h4>
                    <p className="text-[11px] truncate" style={{ color: 'var(--kuro-text-muted)' }}>
                      {v.originalFilename}
                    </p>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleExportVideo(v)}
                      className="p-2 rounded-xl hover:bg-white/10"
                      title="Descargar"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteVideos([v.id])}
                      className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Folder Modal */}
      {newFolderOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setNewFolderOpen(false)}>
          <div
            className="w-full max-w-sm rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold">Nueva carpeta de vídeos</h3>
            <input
              type="text"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="Ej. Anime, Clips..."
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setNewFolderOpen(false)} className="px-3 py-1.5 rounded-xl text-xs font-bold">
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (folderName.trim()) {
                    onCreateFolder(folderName.trim());
                    setFolderName('');
                    setNewFolderOpen(false);
                  }
                }}
                className="px-4 py-1.5 rounded-xl text-xs font-extrabold text-white"
                style={{ backgroundColor: 'var(--kuro-accent)' }}
              >
                Crear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remote Video URL Modal */}
      {urlModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setUrlModalOpen(false)}>
          <div
            className="w-full max-w-md rounded-2xl border p-5 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold">Descargar / Guardar Vídeo desde URL</h3>
            <input
              type="text"
              value={remoteTitle}
              onChange={(e) => setRemoteTitle(e.target.value)}
              placeholder="Título del vídeo (opcional)"
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
            />
            <input
              type="url"
              value={remoteUrl}
              onChange={(e) => setRemoteUrl(e.target.value)}
              placeholder="https://ejemplo.com/video.mp4"
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
            />
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setUrlModalOpen(false)} className="px-3 py-2 rounded-xl text-xs font-bold">
                Cancelar
              </button>
              <button
                disabled={!remoteUrl.trim() || isBusy}
                onClick={async () => {
                  setIsBusy(true);
                  await onAddRemoteVideo(remoteTitle.trim() || 'Vídeo Web', remoteUrl.trim(), selectedFolderId);
                  setIsBusy(false);
                  setRemoteUrl('');
                  setRemoteTitle('');
                  setUrlModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--kuro-accent)' }}
              >
                {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Descargar a Videoteca
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
