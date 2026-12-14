import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  FileText,
  FolderPlus,
  Lock,
  LockOpen,
  Shield,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { NavTab, PrivateVaultFolder, PrivateVaultItemMeta } from '../../types/kuro';
import { LibrarySectionSwitcherStrip } from './LibraryScreen';

interface PrivateVaultScreenProps {
  isConfigured: boolean;
  isUnlocked: boolean;
  folders: PrivateVaultFolder[];
  items: PrivateVaultItemMeta[];
  onInitializePassword: (password: string) => Promise<void>;
  onUnlock: (password: string) => Promise<boolean>;
  onLock: () => void;
  onImportFiles: (files: FileList, folderId: string | null) => Promise<void>;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (id: string) => void;
  onOpenVaultItem: (item: PrivateVaultItemMeta) => Promise<void>;
  onDeleteVaultItem: (id: string) => Promise<void>;
  onNavigateTab: (t: NavTab) => void;
  onSwitchShelf: (shelf: 'all' | 'manga' | 'books') => void;
}

export const PrivateVaultScreen: React.FC<PrivateVaultScreenProps> = ({
  isConfigured,
  isUnlocked,
  folders,
  items,
  onInitializePassword,
  onUnlock,
  onLock,
  onImportFiles,
  onCreateFolder,
  onDeleteFolder,
  onOpenVaultItem,
  onDeleteVaultItem,
  onNavigateTab,
  onSwitchShelf
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pass1, setPass1] = useState('');
  const [pass2, setPass2] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderModal, setShowFolderModal] = useState(false);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pass1.length < 4) {
      setAuthError('Usa al menos 4 caracteres.');
      return;
    }
    if (pass1 !== pass2) {
      setAuthError('Las contraseñas no coinciden.');
      return;
    }
    setAuthError('');
    await onInitializePassword(pass1);
    setPass1('');
    setPass2('');
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onUnlock(pass1);
    if (!ok) {
      setAuthError('Contraseña incorrecta.');
    } else {
      setAuthError('');
      setPass1('');
    }
  };

  const visibleItems = items.filter((i) => !selectedFolderId || i.folderId === selectedFolderId);

  return (
    <div className="flex-1 overflow-y-auto pb-24">
      <LibrarySectionSwitcherStrip
        activeSection="private"
        onSelectSection={(sec) => {
          if (sec === 'videos') onNavigateTab('VIDEOS');
          else if (sec === 'private') return;
          else {
            onSwitchShelf(sec);
            onNavigateTab('LIBRARY');
          }
        }}
      />

      <div className="px-4 py-4 max-w-4xl mx-auto">
        {!isConfigured ? (
          <form
            onSubmit={handleSetup}
            className="max-w-md mx-auto mt-6 rounded-3xl border p-6 space-y-4"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-emerald-500/15 text-emerald-400">
              <Shield className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h2 className="text-lg font-extrabold">Configurar Bóveda Privada AES-256</h2>
              <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
                Todos los archivos guardados aquí se cifran localmente con PBKDF2 + AES-GCM antes de escribirse.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={pass1}
                  onChange={(e) => setPass1(e.target.value)}
                  placeholder="Contraseña de la bóveda"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none pr-10"
                  style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-2.5 opacity-60"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <input
                type={showPass ? 'text' : 'password'}
                value={pass2}
                onChange={(e) => setPass2(e.target.value)}
                placeholder="Confirmar contraseña"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
              />
              {authError && <p className="text-xs text-rose-400 font-semibold">{authError}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-sm font-extrabold text-white"
              style={{ backgroundColor: 'var(--kuro-accent)' }}
            >
              Crear Bóveda Cifrada
            </button>
          </form>
        ) : !isUnlocked ? (
          <form
            onSubmit={handleUnlock}
            className="max-w-md mx-auto mt-6 rounded-3xl border p-6 space-y-4"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-violet-500/15 text-violet-400">
              <Lock className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h2 className="text-lg font-extrabold">Bóveda Privada Bloqueada</h2>
              <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
                Introduce tu contraseña para descifrar tus {items.length} elemento(s) privados.
              </p>
            </div>

            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={pass1}
                onChange={(e) => setPass1(e.target.value)}
                placeholder="Contraseña"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none pr-10"
                style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-2.5 opacity-60"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {authError && <p className="text-xs text-rose-400 font-semibold">{authError}</p>}

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-sm font-extrabold text-white flex items-center justify-center gap-2"
              style={{ backgroundColor: 'var(--kuro-accent)' }}
            >
              <LockOpen className="w-4 h-4" /> Desbloquear
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              onChange={async (e) => {
                if (e.target.files?.length) {
                  await onImportFiles(e.target.files, selectedFolderId);
                  e.currentTarget.value = '';
                }
              }}
            />

            {/* Header */}
            <div
              className="rounded-3xl border p-4 flex flex-wrap items-center justify-between gap-3"
              style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'rgba(16,185,129,0.35)' }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold">Bóveda Desbloqueada (AES-GCM 256)</h2>
                  <p className="font-mono-kuro text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
                    {items.length} archivos cifrados localmente
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => fileRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
                  style={{ backgroundColor: 'var(--kuro-accent)' }}
                >
                  <Upload className="w-4 h-4" /> Añadir archivos
                </button>
                <button
                  onClick={() => setShowFolderModal(true)}
                  className="p-2 rounded-xl border hover:bg-white/5"
                  style={{ borderColor: 'var(--kuro-border)' }}
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
                <button
                  onClick={onLock}
                  className="px-3 py-2 rounded-xl text-xs font-bold border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 flex items-center gap-1"
                >
                  <Lock className="w-3.5 h-3.5" /> Bloquear
                </button>
              </div>
            </div>

            {/* Folders */}
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                onClick={() => setSelectedFolderId(null)}
                className="px-3 py-1.5 rounded-full text-xs font-bold border shrink-0"
                style={{
                  backgroundColor: selectedFolderId === null ? 'var(--kuro-accent-subtle)' : 'var(--kuro-bg-card)',
                  borderColor: selectedFolderId === null ? 'var(--kuro-accent)' : 'var(--kuro-border)'
                }}
              >
                Todos ({items.length})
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
                  <button onClick={() => onDeleteFolder(f.id)} className="p-1 text-rose-400">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Items */}
            {visibleItems.length === 0 ? (
              <div
                className="rounded-3xl border p-8 text-center space-y-2"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <Lock className="w-8 h-8 mx-auto opacity-50" />
                <p className="text-sm font-bold">Sin elementos cifrados todavía</p>
                <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
                  Importa imágenes, vídeos, PDFs o cómics privados para protegerlos con cifrado local.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {visibleItems.map((it) => (
                  <div
                    key={it.id}
                    onClick={() => onOpenVaultItem(it)}
                    className="p-3.5 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-500/40"
                    style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold truncate">{it.title}</h4>
                        <p className="font-mono-kuro text-[11px]" style={{ color: 'var(--kuro-text-muted)' }}>
                          {it.formatExt.toUpperCase()} · {(it.originalSizeBytes / 1024).toFixed(0)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteVaultItem(it.id);
                      }}
                      className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setShowFolderModal(false)}>
          <div
            className="w-full max-w-sm rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold">Nueva carpeta privada</h3>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nombre de carpeta"
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowFolderModal(false)} className="px-3 py-1.5 rounded-xl text-xs font-bold">
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (newFolderName.trim()) {
                    onCreateFolder(newFolderName.trim());
                    setNewFolderName('');
                    setShowFolderModal(false);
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
    </div>
  );
};
