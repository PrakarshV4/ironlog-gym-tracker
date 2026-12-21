import React, { useEffect } from 'react';
import { Pause, Play, Plus, Timer, X } from 'lucide-react';

interface RestTimerProps {
  secondsLeft: number;
  running: boolean;
  onTick: () => void;
  onToggle: () => void;
  onAddSeconds: (delta: number) => void;
  onSetPreset: (seconds: number) => void;
  onClose: () => void;
}

const PRESETS = [60, 90, 120, 180];

export const RestTimer: React.FC<RestTimerProps> = ({
  secondsLeft,
  running,
  onTick,
  onToggle,
  onAddSeconds,
  onSetPreset,
  onClose,
}) => {
  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const id = window.setInterval(onTick, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft, onTick]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const finished = secondsLeft === 0;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-40 w-[calc(100%-2rem)] max-w-md md:w-80 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md shadow-xl p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              finished
                ? 'bg-emerald-500 text-slate-950 animate-pulse'
                : 'bg-[var(--surface-muted)] text-emerald-500'
            }`}
          >
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wide">
              {finished ? 'Rest complete' : 'Rest timer'}
            </div>
            <div className="text-lg font-bold tabular-nums leading-tight">
              {mins}:{secs}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddSeconds(15)}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-muted)] text-xs font-medium hover:bg-[var(--border)] transition flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" />
            15s
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-label={running ? 'Pause timer' : 'Start timer'}
            className="p-2 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-600 transition"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rest timer"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5 mt-2.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onSetPreset(p)}
            className={`py-1 rounded-lg text-xs font-medium transition ${
              secondsLeft === p
                ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {p >= 60 ? `${p / 60}m` : `${p}s`}
          </button>
        ))}
      </div>
    </div>
  );
};
