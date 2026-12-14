import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CloudDownload,
  ExternalLink,
  Pause,
  Play,
  Sparkles,
  Trash2,
  XCircle
} from 'lucide-react';
import { BackgroundTaskItem } from '../../types/kuro';

interface DownloadsScreenProps {
  tasks: BackgroundTaskItem[];
  onPauseTask: (id: string) => void;
  onResumeTask: (id: string) => void;
  onCancelTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
  onClearFinished: () => void;
  onOpenCreatedItem: (mangaId: string) => void;
  onOpenAutoManga: () => void;
  onOpenAutoNovel: () => void;
}

export const DownloadsScreen: React.FC<DownloadsScreenProps> = ({
  tasks,
  onPauseTask,
  onResumeTask,
  onCancelTask,
  onRemoveTask,
  onClearFinished,
  onOpenCreatedItem,
  onOpenAutoManga,
  onOpenAutoNovel
}) => {
  const [filterTab, setFilterTab] = useState<'active' | 'paused' | 'completed'>('active');

  const activeTasks = tasks.filter((t) => t.status === 'running' || t.status === 'queued');
  const pausedTasks = tasks.filter(
    (t) => t.status === 'paused' || t.status === 'failed' || t.status === 'cancelled'
  );
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const list =
    filterTab === 'active' ? activeTasks : filterTab === 'paused' ? pausedTasks : completedTasks;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 pb-24">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Header Card */}
        <div
          className="rounded-3xl border p-4 sm:p-5 space-y-3"
          style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--kuro-accent-subtle)', color: 'var(--kuro-accent)' }}
              >
                <CloudDownload className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold">Cola de Descargas</h1>
                <p className="font-mono-kuro text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
                  {activeTasks.length} activas · {pausedTasks.length} pausa · {completedTasks.length} listas
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(completedTasks.length > 0 || pausedTasks.length > 0) && (
                <button
                  onClick={onClearFinished}
                  className="px-3 py-2 rounded-xl text-xs font-bold border hover:bg-white/5"
                  style={{ borderColor: 'var(--kuro-border)' }}
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={onOpenAutoManga}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--kuro-accent)' }}
            >
              <Sparkles className="w-3.5 h-3.5" /> Nueva descarga Manga URL
            </button>
            <button
              onClick={onOpenAutoNovel}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 hover:bg-white/5"
              style={{ borderColor: 'var(--kuro-border)', backgroundColor: 'var(--kuro-bg-elevated)' }}
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" /> Nueva novela URL (EPUB)
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'active', label: `Activas (${activeTasks.length})` },
              { id: 'paused', label: `Pausadas / Error (${pausedTasks.length})` },
              { id: 'completed', label: `Completadas (${completedTasks.length})` }
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setFilterTab(t.id)}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold border"
              style={{
                backgroundColor: filterTab === t.id ? 'var(--kuro-accent)' : 'var(--kuro-bg-card)',
                borderColor: filterTab === t.id ? 'var(--kuro-accent)' : 'var(--kuro-border)',
                color: filterTab === t.id ? '#fff' : 'var(--kuro-text-secondary)'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Task List */}
        {list.length === 0 ? (
          <div
            className="rounded-3xl border p-8 text-center space-y-2"
            style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
          >
            <CloudDownload className="w-8 h-8 mx-auto opacity-50" />
            <p className="text-sm font-bold">No hay descargas en esta categoría</p>
            <p className="text-xs" style={{ color: 'var(--kuro-text-secondary)' }}>
              Inicia una extracción desde URL de manga o novela para seguir el progreso aquí.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {list.map((task) => {
              const pct =
                task.progressTotal > 0
                  ? Math.min(100, Math.round((task.progressDone / task.progressTotal) * 100))
                  : 0;
              return (
                <div
                  key={task.id}
                  className="rounded-2xl border p-4 space-y-2.5"
                  style={{ backgroundColor: 'var(--kuro-bg-card)', borderColor: 'var(--kuro-border)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-kuro text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10">
                          {task.type}
                        </span>
                        <h3 className="text-sm font-extrabold truncate">{task.title}</h3>
                      </div>
                      <p className="text-xs mt-1" style={{ color: 'var(--kuro-text-secondary)' }}>
                        {task.statusText}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {task.status === 'running' && (
                        <button onClick={() => onPauseTask(task.id)} className="p-2 rounded-xl hover:bg-white/10">
                          <Pause className="w-4 h-4" />
                        </button>
                      )}
                      {task.status === 'paused' && (
                        <button onClick={() => onResumeTask(task.id)} className="p-2 rounded-xl hover:bg-white/10">
                          <Play className="w-4 h-4" />
                        </button>
                      )}
                      {(task.status === 'running' || task.status === 'queued') && (
                        <button onClick={() => onCancelTask(task.id)} className="p-2 rounded-xl hover:bg-rose-500/15 text-rose-400">
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                      {task.createdMangaId && task.status === 'completed' && (
                        <button
                          onClick={() => onOpenCreatedItem(task.createdMangaId!)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1"
                          style={{ backgroundColor: 'var(--kuro-accent)' }}
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Abrir
                        </button>
                      )}
                      <button onClick={() => onRemoveTask(task.id)} className="p-2 rounded-xl hover:bg-white/10 text-zinc-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${task.status === 'completed' ? 100 : pct}%`,
                          backgroundColor:
                            task.status === 'completed'
                              ? 'var(--kuro-success)'
                              : task.status === 'failed'
                                ? 'var(--kuro-danger)'
                                : 'var(--kuro-accent)'
                        }}
                      />
                    </div>
                    <span className="font-mono-kuro text-[11px] font-bold">
                      {task.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 inline" />
                      ) : (
                        `${task.progressDone}/${task.progressTotal}`
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
