import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  History,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  calcSessionCompletedSets,
  calcSessionVolume,
  compareWorkoutToPrevious,
  formatDateLong,
  formatDateShort,
  getLastPerformance,
  getTodayKey,
  makeId,
  shiftDate,
} from '../utils/workout';
import type { Exercise, Routine, WorkoutExercise, WorkoutSession, WorkoutSet } from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';

interface WorkoutLoggerProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  workouts: Record<string, WorkoutSession>;
  routines: Routine[];
  exercises: Exercise[];
  onSaveWorkout: (session: WorkoutSession) => void;
  onDeleteWorkout: (date: string) => void;
  onCreateCustomExercise: (exercise: Exercise) => Promise<void>;
  onStartRestTimer: () => void;
}

export const WorkoutLogger: React.FC<WorkoutLoggerProps> = ({
  selectedDate,
  onSelectDate,
  workouts,
  routines,
  exercises,
  onSaveWorkout,
  onDeleteWorkout,
  onCreateCustomExercise,
  onStartRestTimer,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const session = workouts[selectedDate];
  const todayKey = getTodayKey();
  const isToday = selectedDate === todayKey;

  const { done: doneSets, total: totalSets } = calcSessionCompletedSets(session);
  const totalVolume = calcSessionVolume(session);

  const comparison = useMemo(() => {
    if (!session || session.exercises.length === 0) return null;
    return compareWorkoutToPrevious(workouts, selectedDate);
  }, [workouts, selectedDate, session]);

  const previousWorkout = useMemo(() => {
    const prevDate = Object.keys(workouts)
      .filter((d) => d < selectedDate)
      .sort((a, b) => b.localeCompare(a))[0];
    return prevDate ? workouts[prevDate] : null;
  }, [workouts, selectedDate]);

  const ensureSession = (baseTitle = 'Workout'): WorkoutSession => {
    if (session) return session;
    return {
      date: selectedDate,
      title: baseTitle,
      exercises: [],
      updatedAt: new Date().toISOString(),
    };
  };

  const commit = (next: WorkoutSession) => {
    onSaveWorkout({ ...next, updatedAt: new Date().toISOString() });
  };

  const handleAddExercise = (exercise: Exercise) => {
    const current = ensureSession();
    const last = getLastPerformance(workouts, exercise.id, selectedDate);
    const defaultSetCount = last ? Math.min(Math.max(last.sets.length, 1), 6) : 3;
    const sets: WorkoutSet[] = Array.from({ length: defaultSetCount }).map(() => ({
      id: makeId(),
      weightKg: '',
      reps: '',
      completed: false,
    }));
    const newEx: WorkoutExercise = {
      id: makeId(),
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      muscleGroup: exercise.muscleGroup,
      sets,
    };
    commit({
      ...current,
      exercises: [...current.exercises, newEx],
    });
  };

  const handleStartRoutine = (routine: Routine) => {
    const builtExercises: WorkoutExercise[] = routine.exercises.map((tpl) => ({
      id: makeId(),
      exerciseId: tpl.exerciseId,
      exerciseName: tpl.exerciseName,
      muscleGroup: tpl.muscleGroup,
      sets: Array.from({ length: tpl.defaultSets }).map(() => ({
        id: makeId(),
        weightKg: '',
        reps: '',
        completed: false,
      })),
    }));
    commit({
      date: selectedDate,
      title: routine.name,
      exercises: builtExercises,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCopyPrevious = () => {
    if (!previousWorkout) return;
    const copiedExercises: WorkoutExercise[] = previousWorkout.exercises.map((ex) => ({
      id: makeId(),
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      muscleGroup: ex.muscleGroup,
      sets: ex.sets.map((s) => ({
        id: makeId(),
        weightKg: s.weightKg,
        reps: s.reps,
        completed: false,
      })),
    }));
    commit({
      date: selectedDate,
      title: previousWorkout.title,
      exercises: copiedExercises,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateSet = (
    exerciseRowId: string,
    setId: string,
    patch: Partial<WorkoutSet>,
    triggerTimer = false
  ) => {
    if (!session) return;
    const nextExercises = session.exercises.map((ex) => {
      if (ex.id !== exerciseRowId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
      };
    });
    commit({ ...session, exercises: nextExercises });
    if (triggerTimer && patch.completed) {
      onStartRestTimer();
    }
  };

  const handleAddSet = (exerciseRowId: string) => {
    if (!session) return;
    const nextExercises = session.exercises.map((ex) => {
      if (ex.id !== exerciseRowId) return ex;
      const lastSet = ex.sets[ex.sets.length - 1];
      return {
        ...ex,
        sets: [
          ...ex.sets,
          {
            id: makeId(),
            weightKg: lastSet ? lastSet.weightKg : '',
            reps: lastSet ? lastSet.reps : '',
            completed: false,
          },
        ],
      };
    });
    commit({ ...session, exercises: nextExercises });
  };

  const handleRemoveSet = (exerciseRowId: string, setId: string) => {
    if (!session) return;
    const nextExercises = session.exercises.map((ex) => {
      if (ex.id !== exerciseRowId) return ex;
      return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
    });
    commit({ ...session, exercises: nextExercises });
  };

  const handleRemoveExercise = (exerciseRowId: string) => {
    if (!session) return;
    commit({
      ...session,
      exercises: session.exercises.filter((ex) => ex.id !== exerciseRowId),
    });
  };

  const handleUpdateNote = (exerciseRowId: string, note: string) => {
    if (!session) return;
    commit({
      ...session,
      exercises: session.exercises.map((ex) => (ex.id === exerciseRowId ? { ...ex, note } : ex)),
    });
  };

  return (
    <div className="space-y-4">
      {/* Date Navigation Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectDate(shiftDate(selectedDate, -1))}
            aria-label="Previous day"
            className="p-2 rounded-xl hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center flex-1 min-w-0">
            <div className="flex items-center justify-center gap-2">
              <span className="text-base font-bold truncate">{formatDateLong(selectedDate)}</span>
              {isToday && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                  Today
                </span>
              )}
            </div>
            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="text-xs text-emerald-500 font-medium hover:underline mt-0.5"
              >
                Jump to Today
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectDate(shiftDate(selectedDate, 1))}
            aria-label="Next day"
            className="p-2 rounded-xl hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Stats */}
        {session && session.exercises.length > 0 && (
          <div className="space-y-3 mt-3 pt-3 border-t border-[var(--border)]">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs text-[var(--text-muted)]">Exercises</div>
                <div className="text-sm font-bold">{session.exercises.length}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Sets Done</div>
                <div className="text-sm font-bold tabular-nums">
                  {doneSets} / {totalSets}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Volume</div>
                <div className="text-sm font-bold tabular-nums">
                  {totalVolume.toLocaleString()} kg
                </div>
              </div>
            </div>

            {comparison && totalVolume > 0 && (
              <div
                className={`rounded-xl px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border ${
                  comparison.verdict === 'pr' || comparison.verdict === 'better'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                    : comparison.verdict === 'lighter'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                    : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text-muted)]'
                }`}
              >
                <span className="font-semibold inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  {comparison.verdictLabel}
                </span>
                <span className="text-[11px] opacity-90">{comparison.verdictSummary}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty Day State */}
      {!session || session.exercises.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5">
          <div className="text-center">
            <h2 className="text-base font-semibold">No workout logged for this day</h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Start with a saved routine, copy your last session, or pick exercises one by one.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-sm flex items-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              Add Exercise
            </button>
            {previousWorkout && (
              <button
                type="button"
                onClick={handleCopyPrevious}
                className="px-4 py-2.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-muted)] text-sm font-medium flex items-center gap-1.5 transition"
              >
                <Copy className="w-4 h-4" />
                Copy {formatDateShort(previousWorkout.date)}
              </button>
            )}
          </div>

          {routines.length > 0 && (
            <div className="pt-3 border-t border-[var(--border)]">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)] mb-2.5">
                Quick-Start Routine
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {routines.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleStartRoutine(r)}
                    className="text-left p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-emerald-500/50 transition"
                  >
                    <div className="text-sm font-semibold">{r.name}</div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {r.exercises.length} exercises
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Workout Title Input */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={session.title}
              onChange={(e) => commit({ ...session, title: e.target.value })}
              placeholder="Workout title (e.g. Push Day)"
              className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete this entire workout day?')) {
                  onDeleteWorkout(selectedDate);
                }
              }}
              aria-label="Delete workout"
              className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-rose-500 hover:border-rose-500/40 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Exercise Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {session.exercises.map((ex) => {
            const last = getLastPerformance(workouts, ex.exerciseId, selectedDate);
            const showNote = openNotes[ex.id] || Boolean(ex.note);

            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[var(--border)] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold leading-snug">{ex.exerciseName}</h3>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
                        {ex.muscleGroup}
                      </span>
                    </div>
                    {last && (
                      <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] mt-1">
                        <History className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          Last ({formatDateShort(last.date)}):{' '}
                          {last.sets.map((s) => `${s.weightKg}kg×${s.reps}`).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenNotes((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                      }
                      aria-label="Toggle note"
                      className={`p-1.5 rounded-lg transition ${
                        showNote
                          ? 'text-emerald-500 bg-emerald-500/10'
                          : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <StickyNote className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveExercise(ex.id)}
                      aria-label="Remove exercise"
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {showNote && (
                  <div className="px-4 py-2 bg-[var(--bg)] border-b border-[var(--border)]">
                    <input
                      type="text"
                      value={ex.note || ''}
                      onChange={(e) => handleUpdateNote(ex.id, e.target.value)}
                      placeholder="Optional note (e.g., slow negatives, felt strong)..."
                      className="w-full text-xs bg-transparent text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:outline-none"
                    />
                  </div>
                )}

                <div className="p-3 space-y-2">
                  <div className="grid grid-cols-[2.25rem_1fr_1fr_2.75rem_2rem] gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)] text-center">
                    <span>Set</span>
                    <span>Weight (kg)</span>
                    <span>Reps</span>
                    <span>Done</span>
                    <span />
                  </div>

                  {ex.sets.map((s, idx) => (
                    <div
                      key={s.id}
                      className={`grid grid-cols-[2.25rem_1fr_1fr_2.75rem_2rem] gap-2 items-center rounded-xl p-1 transition ${
                        s.completed ? 'bg-emerald-500/10' : ''
                      }`}
                    >
                      <span className="text-xs font-bold text-center text-[var(--text-muted)] tabular-nums">
                        {idx + 1}
                      </span>

                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        placeholder={last?.sets[idx] ? String(last.sets[idx].weightKg) : '0'}
                        value={s.weightKg}
                        onChange={(e) =>
                          handleUpdateSet(ex.id, s.id, {
                            weightKg: e.target.value === '' ? '' : Number(e.target.value),
                          })
                        }
                        className="w-full text-center py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />

                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        placeholder={last?.sets[idx] ? String(last.sets[idx].reps) : '0'}
                        value={s.reps}
                        onChange={(e) =>
                          handleUpdateSet(ex.id, s.id, {
                            reps: e.target.value === '' ? '' : Number(e.target.value),
                          })
                        }
                        className="w-full text-center py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateSet(
                            ex.id,
                            s.id,
                            { completed: !s.completed },
                            !s.completed
                          )
                        }
                        aria-label={s.completed ? 'Mark set incomplete' : 'Mark set complete'}
                        className={`h-9 w-full rounded-lg flex items-center justify-center transition ${
                          s.completed
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:bg-[var(--border)]'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveSet(ex.id, s.id)}
                        disabled={ex.sets.length <= 1}
                        aria-label="Delete set"
                        className="h-9 w-full rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 disabled:opacity-30 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => handleAddSet(ex.id)}
                    className="w-full py-2 mt-1 rounded-xl bg-[var(--surface-muted)] hover:bg-[var(--border)] text-xs font-semibold text-[var(--text)] transition flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Set
                  </button>
                </div>
              </div>
            );
          })}
          </div>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="w-full py-3 rounded-2xl border border-dashed border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10 font-semibold text-sm transition flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Exercise
          </button>
        </div>
      )}

      {pickerOpen && (
        <ExercisePickerModal
          exercises={exercises}
          onSelect={handleAddExercise}
          onCreateCustom={onCreateCustomExercise}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
};
