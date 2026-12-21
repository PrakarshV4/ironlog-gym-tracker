import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Plus, Search, TrendingUp, Trophy } from 'lucide-react';
import { MUSCLE_GROUPS } from '../data/exercises';
import { formatDateShort, getExerciseHistory } from '../utils/workout';
import type { Equipment, Exercise, MuscleGroup, WorkoutSession } from '../types';

interface ExercisesViewProps {
  exercises: Exercise[];
  workouts: Record<string, WorkoutSession>;
  onCreateCustomExercise: (exercise: Exercise) => Promise<void>;
}

const EQUIPMENT_OPTIONS: Equipment[] = [
  'Barbell',
  'Dumbbell',
  'Machine',
  'Cable',
  'Bodyweight',
  'EZ Bar',
  'Smith Machine',
  'Kettlebell',
];

export const ExercisesView: React.FC<ExercisesViewProps> = ({
  exercises,
  workouts,
  onCreateCustomExercise,
}) => {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'All'>('All');
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('Chest');
  const [equipment, setEquipment] = useState<Equipment>('Dumbbell');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises
      .filter((e) => (group === 'All' ? true : e.muscleGroup === group))
      .filter(
        (e) =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.muscleGroup.toLowerCase().includes(q) ||
          e.equipment.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [exercises, query, group]);

  const history = useMemo(() => {
    if (!selected) return [];
    return getExerciseHistory(workouts, selected.id);
  }, [workouts, selected]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const ex: Exercise = {
      id: `custom-${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name: trimmed,
      muscleGroup,
      equipment,
      isCustom: true,
    };
    await onCreateCustomExercise(ex);
    setName('');
    setAdding(false);
  };

  if (selected) {
    const prWeight = history.reduce((m, h) => Math.max(m, h.maxWeight), 0);
    const pr1RM = history.reduce((m, h) => Math.max(m, h.best1RM), 0);
    const chartData = history.map((h) => ({
      date: formatDateShort(h.date),
      maxWeight: h.maxWeight,
      volume: h.volume,
    }));

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="w-4 h-4" />
          All Exercises
        </button>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-lg font-bold">{selected.name}</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {selected.muscleGroup} · {selected.equipment}
          </p>

          <div className="grid grid-cols-3 gap-2 mt-4">
            <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-center">
              <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-center gap-1">
                <Trophy className="w-3 h-3 text-amber-500" /> Best Weight
              </div>
              <div className="text-base font-bold mt-1 tabular-nums">{prWeight} kg</div>
            </div>
            <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-center">
              <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-500" /> Est. 1RM
              </div>
              <div className="text-base font-bold mt-1 tabular-nums">{pr1RM} kg</div>
            </div>
            <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-center">
              <div className="text-[11px] text-[var(--text-muted)]">Sessions</div>
              <div className="text-base font-bold mt-1 tabular-nums">{history.length}</div>
            </div>
          </div>
        </div>

        {chartData.length >= 2 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)] mb-3">
              Max Weight Progress (kg)
            </h3>
            <div className="h-52 md:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} unit=" kg" width={48} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      color: 'var(--text)',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="maxWeight"
                    name="Max Weight (kg)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#10b981' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-sm text-[var(--text-muted)]">
            Log this exercise on at least 2 days to unlock your progress chart.
          </div>
        )}

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)] px-1">
            Past Sessions
          </h3>
          {history.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-muted)]">
              You haven&apos;t logged {selected.name} yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[...history].reverse().map((entry) => (
              <div
                key={entry.date}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div className="flex items-center justify-between text-sm font-semibold mb-1.5">
                  <span>{formatDateShort(entry.date)}</span>
                  <span className="text-emerald-500 tabular-nums">
                    Vol: {entry.volume.toLocaleString()} kg
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {entry.sets.map((s, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[var(--surface-muted)] font-medium tabular-nums"
                    >
                      {s.weightKg} kg × {s.reps}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">Exercises ({exercises.length})</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Tap any exercise to view history &amp; PRs in kg.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-semibold flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          Custom
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
        >
          <input
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Exercise name..."
            className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={muscleGroup}
              onChange={(e) => setMuscleGroup(e.target.value as MuscleGroup)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            >
              {MUSCLE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={equipment}
              onChange={(e) => setEquipment(e.target.value as Equipment)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            >
              {EQUIPMENT_OPTIONS.map((eq) => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="flex-1 py-2 rounded-xl border border-[var(--border)] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold"
            >
              Save Exercise
            </button>
          </div>
        </form>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search all exercises..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(['All', ...MUSCLE_GROUPS] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${
              group === g
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {filtered.map((ex) => {
          const hist = getExerciseHistory(workouts, ex.id);
          const pr = hist.reduce((m, h) => Math.max(m, h.maxWeight), 0);
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelected(ex)}
              className="w-full flex items-center justify-between px-4 py-3 text-left rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-emerald-500/50 hover:bg-[var(--surface-muted)]/60 transition"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{ex.name}</div>
                <div className="text-xs text-[var(--text-muted)]">
                  {ex.muscleGroup} · {ex.equipment}
                  {ex.isCustom ? ' · Custom' : ''}
                </div>
              </div>
              {pr > 0 && (
                <div className="text-xs font-semibold text-emerald-500 shrink-0 ml-2 tabular-nums">
                  PR {pr} kg
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
