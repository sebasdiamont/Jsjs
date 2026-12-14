import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Captions } from 'lucide-react';
import { VideoItem } from '../../types/kuro';
import { KuroBinaryDb, StoredVideoContent } from '../../services/storage';

interface SrtCue {
  startSec: number;
  endSec: number;
  text: string;
}

function parseSrtTime(t: string): number {
  const m = t.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

function parseSrt(raw: string): SrtCue[] {
  const blocks = raw.replace(/\r/g, '').split(/\n\n+/);
  const cues: SrtCue[] = [];
  for (const b of blocks) {
    const lines = b.split('\n').filter(Boolean);
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx < 0) continue;
    const [a, c] = lines[timeLineIdx].split('-->');
    cues.push({
      startSec: parseSrtTime(a),
      endSec: parseSrtTime(c),
      text: lines.slice(timeLineIdx + 1).join('\n')
    });
  }
  return cues;
}

export const VideoPlayerScreen: React.FC<{
  video: VideoItem;
  onClose: () => void;
  onSavePosition: (positionMs: number, durationMs: number) => void;
}> = ({ video, onClose, onSavePosition }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const subRef = useRef<HTMLInputElement | null>(null);
  const [srcUrl, setSrcUrl] = useState<string>('');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [cues, setCues] = useState<SrtCue[]>([]);
  const [activeCue, setActiveCue] = useState<string>('');

  useEffect(() => {
    let url = '';
    (async () => {
      const rec = await KuroBinaryDb.get<StoredVideoContent>(video.id);
      if (rec?.kind === 'video') {
        url = URL.createObjectURL(rec.file);
        setSrcUrl(url);
      } else if (video.sourceUrl) {
        setSrcUrl(video.sourceUrl);
      }
    })();
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [video.id, video.sourceUrl]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col text-white">
      <header className="flex items-center justify-between px-4 py-3 bg-black/80 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-sm font-bold truncate">{video.title}</h2>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={subRef}
            type="file"
            accept=".srt,.vtt"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setCues(parseSrt(await f.text()));
            }}
          />
          <button
            onClick={() => subRef.current?.click()}
            className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold flex items-center gap-1"
          >
            <Captions className="w-4 h-4" /> SRT
          </button>
          <select
            value={playbackRate}
            onChange={(e) => {
              const rate = Number(e.target.value);
              setPlaybackRate(rate);
              if (videoRef.current) videoRef.current.playbackRate = rate;
            }}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 text-xs font-mono-kuro font-bold outline-none"
          >
            {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
              <option key={r} value={r} className="bg-zinc-900">
                {r}×
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="relative flex-1 flex items-center justify-center bg-black overflow-hidden">
        {srcUrl ? (
          <video
            ref={videoRef}
            src={srcUrl}
            controls
            autoPlay
            onLoadedMetadata={(e) => {
              if (video.lastPositionMs > 2000 && video.lastPositionMs < e.currentTarget.duration * 1000) {
                e.currentTarget.currentTime = video.lastPositionMs / 1000;
              }
            }}
            onTimeUpdate={(e) => {
              const cur = e.currentTarget.currentTime;
              const dur = e.currentTarget.duration || 0;
              onSavePosition(Math.round(cur * 1000), Math.round(dur * 1000));
              if (cues.length > 0) {
                const found = cues.find((c) => cur >= c.startSec && cur <= c.endSec);
                setActiveCue(found?.text || '');
              }
            }}
            className="max-w-full max-h-full"
          />
        ) : (
          <p className="text-sm text-zinc-400">Cargando vídeo...</p>
        )}

        {activeCue && (
          <div className="absolute bottom-16 inset-x-4 text-center pointer-events-none">
            <span className="inline-block px-3 py-1.5 rounded-xl bg-black/80 text-white text-sm sm:text-base font-semibold whitespace-pre-line">
              {activeCue}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
