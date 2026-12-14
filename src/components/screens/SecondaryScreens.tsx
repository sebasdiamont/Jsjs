import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  FolderKanban,
  HelpCircle,
  History,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import {
  AppSettings,
  AppThemeMode,
  Collection,
  DiagnosticEvent,
  MangaItem,
  PRESET_PALETTES,
  Series,
  getProgressPercent
} from '../../types/kuro';
import { KuroStrings } from '../../theme/strings';
import { triggerFastBlobDownload } from '../../services/imageEnhancer';

// --- Series Screen ---
export const SeriesScreen: React.FC<{
  series: Series[];
  mangas: MangaItem[];
  strings: KuroStrings;
  onCreateSeries: (title: string, author: string) => void;
  onDeleteSeries: (id: string) => void;
  onAssignMangaToSeries: (mangaId: string, seriesId: string) => void;
  onReadManga: (m: MangaItem) => void;
}> = ({ series, mangas, strings, onCreateSeries, onDeleteSeries, onAssignMangaToSeries, onReadManga }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 pb-24">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-extrabold flex items-center gap-2">
            <Layers className="w-5 h-5 text-violet-400" /> {strings.seriesTitle}
          </h1>
          <button
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            <Plus className="w-4 h-4" /> {strings.newSeries}
          </button>
        </div>

        {series.length === 0 ? (
          <div
            className="rounded-3xl border p-8 text-center space-y-2"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <Layers className="w-8 h-8 mx-auto opacity-50" />
            <p className="text-sm font-bold">Sin series creadas</p>
            <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
              Agrupa tomos, capítulos o sagas completas en una sola serie ordenada.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {series.map((ser) => {
              const members = mangas.filter((m) => m.seriesId === ser.id);
              const unassigned = mangas.filter((m) => !m.seriesId);
              return (
                <div
                  key={ser.id}
                  className="rounded-2xl border p-4 space-y-3"
                  style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold">{ser.title}</h3>
                      <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
                        {ser.author || 'Autor'} · {members.length} tomo(s)
                      </p>
                    </div>
                    <button onClick={() => onDeleteSeries(ser.id)} className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {members.length > 0 && (
                    <div className="space-y-1.5">
                      {members.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => onReadManga(m)}
                          className="w-full text-left px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between hover:border-violet-500/40"
                          style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
                        >
                          <span className="truncate">{m.title}</span>
                          <span className="font-mono-kuro text-[10px] opacity-70">{getProgressPercent(m)}%</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {unassigned.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onAssignMangaToSeries(e.target.value, ser.id);
                          e.target.value = '';
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                      style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
                    >
                      <option value="">+ Añadir tomo a esta serie...</option>
                      {unassigned.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div
            className="w-full max-w-sm rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold">{strings.newSeries}</h3>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título de la serie"
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
            />
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Autor (opcional)"
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded-xl text-xs font-bold">
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (title.trim()) {
                    onCreateSeries(title.trim(), author.trim());
                    setTitle('');
                    setAuthor('');
                    setModalOpen(false);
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

// --- Collections Screen ---
export const CollectionsScreen: React.FC<{
  collections: Collection[];
  mangas: MangaItem[];
  strings: KuroStrings;
  onCreateCollection: (name: string, color: string) => void;
  onDeleteCollection: (id: string) => void;
  onOpenCollectionInLibrary: (id: string) => void;
}> = ({ collections, mangas, strings, onCreateCollection, onDeleteCollection, onOpenCollectionInLibrary }) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#8B5CF6');

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 pb-24">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-extrabold flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-violet-400" /> {strings.collectionsTitle}
          </h1>
          <button
            onClick={() => setOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--kuro-accent)' }}
          >
            <Plus className="w-4 h-4" /> {strings.newCollection}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {collections.map((c) => {
            const count = mangas.filter((m) => m.collections.includes(c.id)).length;
            return (
              <div
                key={c.id}
                onClick={() => onOpenCollectionInLibrary(c.id)}
                className="rounded-2xl border p-4 cursor-pointer hover:border-violet-500/40 flex items-center justify-between gap-3"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold truncate">{c.name}</h3>
                    <p className="text-xs truncate" style={{ color: 'var(--kuro-text-secondary)' }}>
                      {count} títulos · {c.description}
                    </p>
                  </div>
                </div>
                {!['manga', 'favorites'].includes(c.id) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteCollection(c.id);
                    }}
                    className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div
            className="w-full max-w-sm rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--kuro-bg-surface)', borderColor: 'var(--kuro-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold">Nueva Colección</h3>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre de la colección"
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-input)', borderColor: 'var(--kuro-border)' }}
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold">Color:</span>
              {['#8B5CF6', '#EC4899', '#3B82F6', '#10B981', '#F59E0B', '#E11D48'].map((hex) => (
                <button
                  key={hex}
                  onClick={() => setColor(hex)}
                  className={`w-6 h-6 rounded-full ${color === hex ? 'ring-2 ring-white' : ''}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="px-3 py-1.5 rounded-xl text-xs font-bold">
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (name.trim()) {
                    onCreateCollection(name.trim(), color);
                    setName('');
                    setOpen(false);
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

// --- History & Statistics Screen ---
export const HistoryScreen: React.FC<{
  mangas: MangaItem[];
  strings: KuroStrings;
  onReadManga: (m: MangaItem) => void;
}> = ({ mangas, strings, onReadManga }) => {
  const history = [...mangas]
    .filter((m) => m.lastReadDate > 0)
    .sort((a, b) => b.lastReadDate - a.lastReadDate);

  const totalPagesRead = mangas.reduce((acc, m) => acc + Math.max(0, m.currentPage - 1), 0);
  const completedCount = mangas.filter((m) => m.status === 'completed').length;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 pb-24">
      <div className="max-w-4xl mx-auto space-y-4">
        <h1 className="text-lg font-extrabold flex items-center gap-2">
          <History className="w-5 h-5 text-violet-400" /> {strings.historyTitle}
        </h1>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Obras en biblioteca', value: mangas.length },
            { label: 'Páginas / Caps leídos', value: totalPagesRead },
            { label: 'Completados', value: completedCount }
          ].map((stat, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border"
              style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
            >
              <p className="font-mono-kuro text-xl sm:text-2xl font-extrabold" style={{ color: 'var(--kuro-accent-secondary)' }}>
                {stat.value}
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--kuro-text-secondary)' }}>
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        <h2 className="text-sm font-extrabold pt-2">{strings.recentActivity}</h2>
        {history.length === 0 ? (
          <div
            className="rounded-3xl border p-8 text-center"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <BookOpen className="w-8 h-8 mx-auto opacity-50 mb-2" />
            <p className="text-sm font-bold">{strings.noHistoryYet}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((m) => (
              <div
                key={m.id}
                onClick={() => onReadManga(m)}
                className="p-3 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer hover:border-violet-500/40"
                style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{m.title}</p>
                  <p className="font-mono-kuro text-[11px]" style={{ color: 'var(--kuro-text-muted)' }}>
                    {new Date(m.lastReadDate).toLocaleString()} · Página {m.currentPage}/{m.pageCount}
                  </p>
                </div>
                <span className="font-mono-kuro text-xs font-bold px-2.5 py-1 rounded-lg bg-violet-500/15 text-violet-300">
                  {getProgressPercent(m)}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// --- Settings Screen ---
export const SettingsScreen: React.FC<{
  settings: AppSettings;
  mangas: MangaItem[];
  diagnostics: DiagnosticEvent[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onRestoreBackup: (file: File) => Promise<void>;
  onResetAll: () => Promise<void>;
  onOpenOnboarding: () => void;
}> = ({
  settings,
  mangas,
  diagnostics,
  onUpdateSettings,
  onExportBackup,
  onRestoreBackup,
  onResetAll,
  onOpenOnboarding
}) => {
  const backupRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 pb-24">
      <div className="max-w-3xl mx-auto space-y-5">
        <h1 className="text-lg font-extrabold">Ajustes de Kuro Library</h1>

        {/* Theme & Palettes */}
        <section
          className="rounded-3xl border p-4 sm:p-5 space-y-4"
          style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
        >
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <Palette className="w-4 h-4 text-violet-400" /> Apariencia y Paletas
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'amoled', label: 'Negro AMOLED' },
                { id: 'dark', label: 'Oscuro Grafito' },
                { id: 'light', label: 'Claro Papel' },
                { id: 'system', label: 'Sistema' }
              ] as Array<{ id: AppThemeMode; label: string }>
            ).map((th) => (
              <button
                key={th.id}
                onClick={() => onUpdateSettings({ theme: th.id, useCustomColors: false })}
                className="py-2.5 px-3 rounded-xl text-xs font-bold border"
                style={{
                  backgroundColor: !settings.useCustomColors && settings.theme === th.id ? 'var(--kuro-accent)' : 'var(--kuro-bg-elevated)',
                  borderColor: !settings.useCustomColors && settings.theme === th.id ? 'var(--kuro-accent)' : 'var(--kuro-border)',
                  color: !settings.useCustomColors && settings.theme === th.id ? '#fff' : 'var(--kuro-text-primary)'
                }}
              >
                {th.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--kuro-text-secondary)' }}>
              Paletas de estudio predefinidas
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  onClick={() =>
                    onUpdateSettings({
                      useCustomColors: true,
                      customThemeColors: pal.colors,
                      accentColor: pal.colors.primary
                    })
                  }
                  className="p-2.5 rounded-xl border text-left flex items-center gap-2.5 hover:border-violet-500/50"
                  style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
                >
                  <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: pal.colors.primary }} />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{pal.name}</p>
                    <p className="text-[10px] truncate" style={{ color: 'var(--kuro-text-muted)' }}>
                      {pal.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* AdGuard & Language */}
        <section
          className="rounded-3xl border p-4 sm:p-5 space-y-3"
          style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
        >
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" /> AdGuard DNS e Idioma
          </h2>
          <label className="flex items-center justify-between text-xs font-bold cursor-pointer py-1">
            <span>Activar AdGuard DNS en Zona Web (dns.adguard-dns.com)</span>
            <input
              type="checkbox"
              checked={settings.adGuardDnsEnabled}
              onChange={(e) => onUpdateSettings({ adGuardDnsEnabled: e.target.checked })}
              className="accent-emerald-500 w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-xs font-bold cursor-pointer py-1">
            <span>Bloquear pop-ups y redirecciones incluso tras clic</span>
            <input
              type="checkbox"
              checked={settings.adGuardBlockPopups}
              onChange={(e) => onUpdateSettings({ adGuardBlockPopups: e.target.checked })}
              className="accent-emerald-500 w-4 h-4"
            />
          </label>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold">Idioma de la interfaz</span>
            <select
              value={settings.language}
              onChange={(e) => onUpdateSettings({ language: e.target.value as AppSettings['language'] })}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border outline-none"
              style={{ backgroundColor: 'var(--kuro-bg-elevated)', borderColor: 'var(--kuro-border)' }}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
              <option value="system">Sistema</option>
            </select>
          </div>
        </section>

        {/* Backup & Diagnostics */}
        <section
          className="rounded-3xl border p-4 sm:p-5 space-y-3"
          style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
        >
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400" /> Respaldo y Datos ({mangas.length} títulos)
          </h2>
          <input
            ref={backupRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) await onRestoreBackup(f);
              e.currentTarget.value = '';
            }}
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={onExportBackup}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--kuro-accent)' }}
            >
              <Download className="w-4 h-4" /> Exportar copia JSON
            </button>
            <button
              onClick={() => backupRef.current?.click()}
              className="px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
              style={{ borderColor: 'var(--kuro-border)' }}
            >
              <Upload className="w-4 h-4" /> Restaurar copia
            </button>
            <button
              onClick={onOpenOnboarding}
              className="px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
              style={{ borderColor: 'var(--kuro-border)' }}
            >
              <HelpCircle className="w-4 h-4" /> Ver bienvenida
            </button>
          </div>

          {diagnostics.length > 0 && (
            <div className="pt-2 space-y-1 max-h-36 overflow-y-auto">
              <div className="flex items-center justify-between text-[11px] font-mono-kuro opacity-70">
                <span>Registro reciente ({diagnostics.length})</span>
                <button
                  onClick={() =>
                    triggerFastBlobDownload(
                      new Blob([JSON.stringify(diagnostics, null, 2)], { type: 'application/json' }),
                      'kuro_diagnostics.json'
                    )
                  }
                  className="underline"
                >
                  Descargar log
                </button>
              </div>
              {diagnostics.slice(0, 8).map((d) => (
                <p key={d.id} className="font-mono-kuro text-[10px] truncate opacity-75">
                  [{d.operation}] {d.message}
                </p>
              ))}
            </div>
          )}

          <div className="pt-2 border-t flex items-center justify-between" style={{ borderColor: 'var(--kuro-border)' }}>
            <span className="text-xs text-rose-400 font-semibold">Zona de peligro</span>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restablecer todo
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button onClick={() => setConfirmReset(false)} className="text-xs font-bold px-2 py-1">
                  Cancelar
                </button>
                <button
                  onClick={async () => {
                    await onResetAll();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-rose-600 text-white"
                >
                  Confirmar borrado
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
