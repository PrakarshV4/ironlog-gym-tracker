import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { MUSCLE_GROUPS } from '../data/exercises';
import type { Equipment, Exercise, MuscleGroup } from '../types';

interface ExercisePickerModalProps {
  exercises: Exercise[];
  onSelect: (exercise: Exercise) => void;
  onCreateCustom: (exercise: Exercise) => Promise<void>;
  onClose: () => void;
  title?: string;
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

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  exercises,
  onSelect,
  onCreateCustom,
  onClose,
  title = 'Add Exercise',
}) => {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'All'>('All');
  const [creating, setCreating] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState<MuscleGroup>('Chest');
  const [customEquipment, setCustomEquipment] = useState<Equipment>('Dumbbell');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises
      .filter((ex) => (group === 'All' ? true : ex.muscleGroup === group))
      .filter(
        (ex) =>
          !q ||
          ex.name.toLowerCase().includes(q) ||
          ex.muscleGroup.toLowerCase().includes(q) ||
          ex.equipment.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [exercises, query, group]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const ex: Exercise = {
      id: `custom-${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name: trimmed,
      muscleGroup: customGroup,
      equipment: customEquipment,
      isCustom: true,
    };
    await onCreateCustom(ex);
    onSelect(ex);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-xs p-0 md:p-4">
      <div className="w-full md:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl md:rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--border)]">
          <h2 className="text-base font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {creating ? (
          <form onSubmit={handleCreate} className="p-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Exercise Name
              </label>
              <input
                autoFocus
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g., Incline Machine Press"
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Muscle Group
                </label>
                <select
                  value={customGroup}
                  onChange={(e) => setCustomGroup(e.target.value as MuscleGroup)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm focus:outline-none"
                >
                  {MUSCLE_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Equipment
                </label>
                <select
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value as Equipment)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm focus:outline-none"
                >
                  {EQUIPMENT_OPTIONS.map((eq) => (
                    <option key={eq} value={eq}>
                      {eq}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-medium hover:bg-[var(--surface-muted)]"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-semibold"
              >
                Save &amp; Add
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="p-3 border-b border-[var(--border)] space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search exercises (e.g. Bench, Squat, Cable)..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {(['All', ...MUSCLE_GROUPS] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroup(g)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      group === g
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]">
              {filtered.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    onSelect(ex);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[var(--surface-muted)] transition"
                >
                  <div>
                    <div className="text-sm font-medium">{ex.name}</div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {ex.muscleGroup} · {ex.equipment}
                      {ex.isCustom ? ' · Custom' : ''}
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-emerald-500 shrink-0" />
                </button>
              ))}

              {filtered.length === 0 && (
                <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                  No exercises match &ldquo;{query}&rdquo;.
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[var(--border)] pb-safe">
              <button
                type="button"
                onClick={() => {
                  setCustomName(query);
                  setCreating(true);
                }}
                className="w-full py-2.5 rounded-xl border border-dashed border-emerald-500/50 text-emerald-500 text-sm font-medium hover:bg-emerald-500/10 transition flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Create Custom Exercise
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
