import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Dumbbell } from 'lucide-react';
import {
  calcSessionCompletedSets,
  calcSessionVolume,
  formatDateLong,
  getTodayKey,
} from '../utils/workout';
import type { WorkoutSession } from '../types';

interface HistoryViewProps {
  workouts: Record<string, WorkoutSession>;
  onOpenDate: (date: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const HistoryView: React.FC<HistoryViewProps> = ({ workouts, onOpenDate }) => {
  const today = new Date();
  const todayKey = getTodayKey();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-11

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();

  const monthWorkoutCount = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    return Object.keys(workouts).filter((d) => d.startsWith(prefix) && workouts[d].exercises.length > 0).length;
  }, [workouts, viewYear, viewMonth]);

  const sortedSessions = useMemo(() => {
    return Object.values(workouts)
      .filter((s) => s.exercises.length > 0)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [workouts]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      {/* Calendar Card */}
      <div className="w-full lg:w-[380px] lg:sticky lg:top-20 shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="p-2 rounded-xl hover:bg-[var(--surface-muted)] text-[var(--text-muted)]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <h2 className="text-base font-bold">{monthLabel}</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {monthWorkoutCount} {monthWorkoutCount === 1 ? 'workout' : 'workouts'} this month
            </p>
          </div>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="p-2 rounded-xl hover:bg-[var(--surface-muted)] text-[var(--text-muted)]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="text-center text-[11px] font-semibold text-[var(--text-muted)] py-1"
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayWeekday }).map((_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
              dayNum
            ).padStart(2, '0')}`;
            const hasWorkout = (workouts[dateKey]?.exercises.length || 0) > 0;
            const isToday = dateKey === todayKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => onOpenDate(dateKey)}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-medium transition relative ${
                  hasWorkout
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                    : isToday
                    ? 'border border-emerald-500 text-emerald-500 font-bold'
                    : 'hover:bg-[var(--surface-muted)] text-[var(--text)]'
                }`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Workouts List */}
      <div className="flex-1 w-full space-y-2.5 min-w-0">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)] px-1 flex items-center gap-1.5">
          <CalendarIcon className="w-3.5 h-3.5" />
          Workout Log ({sortedSessions.length})
        </h3>

        {sortedSessions.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <Dumbbell className="w-8 h-8 mx-auto text-[var(--text-muted)] opacity-50 mb-2" />
            <p className="text-sm text-[var(--text-muted)]">
              No workouts logged yet. Tap any date above to log your first session!
            </p>
          </div>
        ) : (
          sortedSessions.map((session) => {
            const vol = calcSessionVolume(session);
            const { done, total } = calcSessionCompletedSets(session);
            return (
              <button
                key={session.date}
                type="button"
                onClick={() => onOpenDate(session.date)}
                className="w-full text-left rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-emerald-500/50 p-4 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">{session.title || 'Workout'}</div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {formatDateLong(session.date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-emerald-500 tabular-nums">
                      {vol.toLocaleString()} kg
                    </div>
                    <div className="text-xs text-[var(--text-muted)] tabular-nums">
                      {done}/{total} sets
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {session.exercises.map((ex) => (
                    <span
                      key={ex.id}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]"
                    >
                      {ex.exerciseName}
                    </span>
                  ))}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
