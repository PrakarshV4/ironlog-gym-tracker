import React, { useState } from 'react';
import { Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import { makeId } from '../utils/workout';
import type { Exercise, Routine, RoutineExerciseTemplate } from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';

interface RoutinesViewProps {
  routines: Routine[];
  exercises: Exercise[];
  onSaveRoutine: (routine: Routine) => Promise<void>;
  onDeleteRoutine: (routineId: string) => Promise<void>;
  onStartRoutine: (routine: Routine) => void;
  onCreateCustomExercise: (exercise: Exercise) => Promise<void>;
}

export const RoutinesView: React.FC<RoutinesViewProps> = ({
  routines,
  exercises,
  onSaveRoutine,
  onDeleteRoutine,
  onStartRoutine,
  onCreateCustomExercise,
}) => {
  const [editing, setEditing] = useState<Routine | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleNew = () => {
    setEditing({
      id: `routine-${makeId()}`,
      name: '',
      exercises: [],
    });
  };

  const handleAddTemplateExercise = (exercise: Exercise) => {
    if (!editing) return;
    const tpl: RoutineExerciseTemplate = {
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      muscleGroup: exercise.muscleGroup,
      defaultSets: 3,
    };
    setEditing({ ...editing, exercises: [...editing.exercises, tpl] });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    await onSaveRoutine({ ...editing, name: editing.name.trim() });
    setEditing(null);
  };

  if (editing) {
    return (
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">
            {routines.some((r) => r.id === editing.id) ? 'Edit Routine' : 'New Routine'}
          </h2>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
            Routine Name
          </label>
          <input
            required
            value={editing.name}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            placeholder="e.g., Upper Body A"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Exercises ({editing.exercises.length})
          </div>

          {editing.exercises.map((tpl, idx) => (
            <div
              key={`${tpl.exerciseId}-${idx}`}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{tpl.exerciseName}</div>
                <div className="text-xs text-[var(--text-muted)]">{tpl.muscleGroup}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                  Sets
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={tpl.defaultSets}
                    onChange={(e) => {
                      const count = Math.max(1, Number(e.target.value) || 1);
                      const next = editing.exercises.map((item, i) =>
                        i === idx ? { ...item, defaultSets: count } : item
                      );
                      setEditing({ ...editing, exercises: next });
                    }}
                    className="w-12 text-center py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm font-semibold"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      exercises: editing.exercises.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="w-full py-2.5 rounded-xl border border-dashed border-emerald-500/50 text-emerald-500 text-sm font-medium hover:bg-emerald-500/10 flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Exercise to Routine
          </button>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-medium hover:bg-[var(--surface-muted)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-semibold"
          >
            Save Routine
          </button>
        </div>

        {pickerOpen && (
          <ExercisePickerModal
            title="Add to Routine"
            exercises={exercises}
            onSelect={handleAddTemplateExercise}
            onCreateCustom={onCreateCustomExercise}
            onClose={() => setPickerOpen(false)}
          />
        )}
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold">Saved Routines</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Reusable splits to start your workout in one tap.
          </p>
        </div>
        <button
          type="button"
          onClick={handleNew}
          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-semibold flex items-center gap-1 transition"
        >
          <Plus className="w-4 h-4" />
          New
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
      {routines.map((routine) => (
        <div
          key={routine.id}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">{routine.name}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {routine.exercises.length} exercises
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setEditing(routine)}
                aria-label="Edit routine"
                className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete "${routine.name}"?`)) {
                    void onDeleteRoutine(routine.id);
                  }
                }}
                aria-label="Delete routine"
                className="p-2 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {routine.exercises.map((tpl, idx) => (
              <span
                key={`${tpl.exerciseId}-${idx}`}
                className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]"
              >
                {tpl.exerciseName} · {tpl.defaultSets}s
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onStartRoutine(routine)}
            className="w-full py-2.5 rounded-xl bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500 hover:text-slate-950 font-semibold text-sm transition flex items-center justify-center gap-1.5"
          >
            <Play className="w-4 h-4" />
            Start for Selected Day
          </button>
        </div>
      ))}
      </div>
    </div>
  );
};
