import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  Compass,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Trash2,
} from 'lucide-react';
import { formatDateShort, getExerciseHistory, getTodayKey, makeId } from '../utils/workout';
import type {
  BodyMetricEntry,
  CalisthenicsSkill,
  ProfileSettings,
  SkillDifficulty,
  SkillMetricType,
  SkillProgressRecord,
  WorkoutSession,
} from '../types';

interface SkillsViewProps {
  skills: CalisthenicsSkill[];
  skillProgress: Record<string, SkillProgressRecord>;
  settings: ProfileSettings;
  workouts: Record<string, WorkoutSession>;
  bodyMetrics: Record<string, BodyMetricEntry>;
  onSaveSkillProgress: (record: SkillProgressRecord) => Promise<void>;
  onSaveCustomSkill: (skill: CalisthenicsSkill) => Promise<void>;
  onSaveSettings: (settings: ProfileSettings) => Promise<void>;
}

const DIFFICULTY_STYLES: Record<SkillDifficulty, string> = {
  Beginner: 'bg-emerald-500/15 text-emerald-500',
  Intermediate: 'bg-amber-500/15 text-amber-500',
  Advanced: 'bg-rose-500/15 text-rose-500',
};

function getRecommendedSkill(
  skills: CalisthenicsSkill[],
  skillProgress: Record<string, SkillProgressRecord>,
  workouts: Record<string, WorkoutSession>,
  bodyMetrics: Record<string, BodyMetricEntry>
): { skill: CalisthenicsSkill; reason: string } | null {
  const isMastered = (skill: CalisthenicsSkill) => {
    const rec = skillProgress[skill.id];
    if (!rec) return false;
    return rec.completedProgressionIds.length >= skill.progressions.length;
  };

  // Get latest body weight if logged
  const latestWeight =
    Object.values(bodyMetrics).sort((a, b) => b.date.localeCompare(a.date))[0]?.weightKg || null;

  // Check gym strength signals
  const benchBest = getExerciseHistory(workouts, 'barbell-bench-press').reduce(
    (m, h) => Math.max(m, h.maxWeight),
    0
  );
  const pullUpReps = getExerciseHistory(workouts, 'pull-ups').reduce(
    (m, h) => Math.max(m, ...h.sets.map((s) => s.reps)),
    0
  );
  const dipReps = getExerciseHistory(workouts, 'tricep-dips').reduce(
    (m, h) => Math.max(m, ...h.sets.map((s) => s.reps)),
    0
  );
  const latBest = getExerciseHistory(workouts, 'lat-pulldown').reduce(
    (m, h) => Math.max(m, h.maxWeight),
    0
  );

  // If they already mastered a skill, suggest its unlocked nextSkillIds first
  for (const s of skills) {
    if (isMastered(s) && s.nextSkillIds) {
      for (const nextId of s.nextSkillIds) {
        const nextSkill = skills.find((k) => k.id === nextId);
        if (nextSkill && !isMastered(nextSkill)) {
          return {
            skill: nextSkill,
            reason: `Unlocked after mastering ${s.name}! It builds directly on your current balance and strength.`,
          };
        }
      }
    }
  }

  // Strength-based intermediate suggestion
  const strongPush = latestWeight ? benchBest >= latestWeight * 0.85 : benchBest >= 60;
  const strongPull = pullUpReps >= 8 || (latestWeight ? latBest >= latestWeight * 0.8 : latBest >= 55);

  if (strongPull && strongPush) {
    const mu = skills.find((s) => s.id === 'muscle-up');
    if (mu && !isMastered(mu)) {
      return {
        skill: mu,
        reason:
          'Your logged pulling & pushing strength looks strong enough to start Bar Muscle-Up progressions!',
      };
    }
  }

  if (strongPull) {
    const fl = skills.find((s) => s.id === 'front-lever');
    if (fl && !isMastered(fl)) {
      return {
        skill: fl,
        reason: 'Your back/pulling numbers give you a great head start on Tuck Front Lever holds.',
      };
    }
  }

  if (dipReps >= 8 || strongPush) {
    const hs = skills.find((s) => s.id === 'frog-stand');
    if (hs && !isMastered(hs)) {
      return {
        skill: hs,
        reason:
          'Your pushing strength is solid — Frog Stand is the easiest and quickest balance skill to unlock first.',
      };
    }
  }

  // Default easiest beginner starting path
  const order = ['frog-stand', 'l-sit', 'elbow-lever', 'pull-up-mastery', 'dip-mastery', 'pistol-squat'];
  for (const id of order) {
    const candidate = skills.find((s) => s.id === id);
    if (candidate && !isMastered(candidate)) {
      return {
        skill: candidate,
        reason:
          id === 'frog-stand'
            ? 'Best first calisthenics skill for almost everyone — quick to learn and unlocks Handstand, Elbow Lever & Planche.'
            : `Great next foundational skill (${candidate.difficulty}) to build control with 1–2 quick sets per session.`,
      };
    }
  }

  const fallback = skills.find((s) => !isMastered(s)) || skills[0];
  return fallback
    ? { skill: fallback, reason: 'Keep building consistency with 1–2 focused practice sets.' }
    : null;
}

export const SkillsView: React.FC<SkillsViewProps> = ({
  skills,
  skillProgress,
  settings,
  workouts,
  bodyMetrics,
  onSaveSkillProgress,
  onSaveCustomSkill,
  onSaveSettings,
}) => {
  const todayKey = getTodayKey();
  const activeSkillId = settings.activeSkillId || skills[0]?.id;
  const activeSkill = skills.find((s) => s.id === activeSkillId) || skills[0];

  const [difficultyFilter, setDifficultyFilter] = useState<'All' | SkillDifficulty>('All');
  const [valueInput, setValueInput] = useState('');
  const [logDate, setLogDate] = useState(todayKey);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [creating, setCreating] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillType, setNewSkillType] = useState<SkillMetricType>('hold');
  const [newSkillDiff, setNewSkillDiff] = useState<SkillDifficulty>('Beginner');
  const [newProgName, setNewProgName] = useState('');
  const [newProgTarget, setNewProgTarget] = useState('30');

  useEffect(() => {
    if (!stopwatchRunning) return;
    const id = window.setInterval(() => {
      setStopwatchSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [stopwatchRunning]);

  const recommendation = useMemo(
    () => getRecommendedSkill(skills, skillProgress, workouts, bodyMetrics),
    [skills, skillProgress, workouts, bodyMetrics]
  );

  const filteredSkills = useMemo(() => {
    if (difficultyFilter === 'All') return skills;
    return skills.filter((s) => s.difficulty === difficultyFilter);
  }, [skills, difficultyFilter]);

  const getRecord = (skillId: string): SkillProgressRecord => {
    return (
      skillProgress[skillId] || {
        skillId,
        currentProgressionIndex: 0,
        completedProgressionIds: [],
        logs: [],
      }
    );
  };

  const activeRecord = activeSkill ? getRecord(activeSkill.id) : null;
  const currentProgression =
    activeSkill && activeRecord
      ? activeSkill.progressions[activeRecord.currentProgressionIndex] ||
        activeSkill.progressions[0]
      : null;

  const activeSkillMastered =
    activeSkill && activeRecord
      ? activeRecord.completedProgressionIds.length >= activeSkill.progressions.length
      : false;

  const nextSuggestedSkills = useMemo(() => {
    if (!activeSkill?.nextSkillIds) return [];
    return activeSkill.nextSkillIds
      .map((id) => skills.find((s) => s.id === id))
      .filter((s): s is CalisthenicsSkill => Boolean(s));
  }, [activeSkill, skills]);

  const progressionLogs = useMemo(() => {
    if (!activeRecord || !currentProgression) return [];
    return activeRecord.logs
      .filter((l) => l.progressionId === currentProgression.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [activeRecord, currentProgression]);

  const bestValue = useMemo(() => {
    let max = 0;
    for (const log of progressionLogs) {
      for (const s of log.sets) {
        if (s.value > max) max = s.value;
      }
    }
    return max;
  }, [progressionLogs]);

  const unit = activeSkill?.metricType === 'hold' ? 's' : 'reps';
  const progressPct = currentProgression
    ? Math.min(100, Math.round((bestValue / Math.max(1, currentProgression.targetValue)) * 100))
    : 0;

  const handleLogSet = async (numericValue: number) => {
    if (!activeSkill || !activeRecord || !currentProgression || numericValue <= 0) return;
    const existingIdx = activeRecord.logs.findIndex(
      (l) => l.date === logDate && l.progressionId === currentProgression.id
    );
    const nextLogs = [...activeRecord.logs];
    const newSet = { id: makeId(), value: Math.round(numericValue) };
    if (existingIdx >= 0) {
      nextLogs[existingIdx] = {
        ...nextLogs[existingIdx],
        sets: [...nextLogs[existingIdx].sets, newSet],
      };
    } else {
      nextLogs.push({
        date: logDate,
        progressionId: currentProgression.id,
        sets: [newSet],
      });
    }
    await onSaveSkillProgress({ ...activeRecord, logs: nextLogs });
    setValueInput('');
  };

  const handleDeleteSet = async (date: string, setId: string) => {
    if (!activeRecord || !currentProgression) return;
    const nextLogs = activeRecord.logs
      .map((l) => {
        if (l.date !== date || l.progressionId !== currentProgression.id) return l;
        return { ...l, sets: l.sets.filter((s) => s.id !== setId) };
      })
      .filter((l) => l.sets.length > 0);
    await onSaveSkillProgress({ ...activeRecord, logs: nextLogs });
  };

  const handleAdvanceProgression = async () => {
    if (!activeSkill || !activeRecord || !currentProgression) return;
    const completed = activeRecord.completedProgressionIds.includes(currentProgression.id)
      ? activeRecord.completedProgressionIds
      : [...activeRecord.completedProgressionIds, currentProgression.id];
    const nextIndex = Math.min(
      activeSkill.progressions.length - 1,
      activeRecord.currentProgressionIndex + 1
    );
    await onSaveSkillProgress({
      ...activeRecord,
      completedProgressionIds: completed,
      currentProgressionIndex: nextIndex,
    });
    setStopwatchRunning(false);
    setStopwatchSeconds(0);
  };

  const handleSelectProgression = async (index: number) => {
    if (!activeRecord) return;
    await onSaveSkillProgress({ ...activeRecord, currentProgressionIndex: index });
    setStopwatchRunning(false);
    setStopwatchSeconds(0);
  };

  const handleSetActiveSkill = async (skillId: string) => {
    await onSaveSettings({ ...settings, activeSkillId: skillId });
    setStopwatchRunning(false);
    setStopwatchSeconds(0);
  };

  const handleCreateCustomSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const skillTitle = newSkillName.trim();
    const firstProg = newProgName.trim() || `${skillTitle} Practice`;
    if (!skillTitle) return;
    const id = `custom-skill-${skillTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const skill: CalisthenicsSkill = {
      id,
      name: skillTitle,
      metricType: newSkillType,
      difficulty: newSkillDiff,
      category: 'Core',
      description: 'Custom calisthenics skill progression.',
      isCustom: true,
      progressions: [
        {
          id: `${id}-step-1`,
          name: firstProg,
          targetValue: Math.max(1, Number(newProgTarget) || 30),
          targetSets: 3,
          tip: 'Focus on clean form and consistent practice sets each session.',
        },
      ],
    };
    await onSaveCustomSkill(skill);
    await onSaveSettings({ ...settings, activeSkillId: id });
    setNewSkillName('');
    setNewProgName('');
    setCreating(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Flame className="w-5 h-5 text-emerald-500" />
            Calisthenics Skills ({skills.length})
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Learn one skill at a time. Log 1–2 quick practice sets every session.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-semibold flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          Custom Skill
        </button>
      </div>

      {/* Smart Recommendation Banner */}
      {recommendation && recommendation.skill.id !== activeSkill?.id && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <Sparkles className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-500">
                Recommended for your current strength: {recommendation.skill.name}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{recommendation.reason}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSetActiveSkill(recommendation.skill.id)}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-semibold"
          >
            Focus This Skill
          </button>
        </div>
      )}

      {creating && (
        <form
          onSubmit={handleCreateCustomSkill}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <input
              autoFocus
              required
              placeholder="Skill name (e.g., L-Sit Pull-Up)"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            />
            <select
              value={newSkillType}
              onChange={(e) => setNewSkillType(e.target.value as SkillMetricType)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            >
              <option value="hold">Hold Time (seconds)</option>
              <option value="reps">Reps</option>
            </select>
            <select
              value={newSkillDiff}
              onChange={(e) => setNewSkillDiff(e.target.value as SkillDifficulty)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <input
              placeholder="First progression (e.g., Tuck Hold)"
              value={newProgName}
              onChange={(e) => setNewProgName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm sm:col-span-2"
            />
            <input
              type="number"
              min="1"
              placeholder={newSkillType === 'hold' ? 'Target seconds (30)' : 'Target reps (8)'}
              value={newProgTarget}
              onChange={(e) => setNewProgTarget(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="flex-1 py-2 rounded-xl border border-[var(--border)] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold"
            >
              Save &amp; Focus Skill
            </button>
          </div>
        </form>
      )}

      {/* Active Focus Skill Hero */}
      {activeSkill && activeRecord && currentProgression && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-4 items-start">
          <div className="rounded-2xl border border-emerald-500/40 bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                    <Star className="w-3 h-3" />
                    Active Focus
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${DIFFICULTY_STYLES[activeSkill.difficulty]}`}
                  >
                    {activeSkill.difficulty}
                  </span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
                    {activeSkill.category}
                  </span>
                </div>
                <h3 className="text-xl font-bold">{activeSkill.name}</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {activeSkill.description}
                </p>
              </div>
              <span className="text-xs font-semibold text-[var(--text-muted)] shrink-0">
                Step {activeRecord.currentProgressionIndex + 1} / {activeSkill.progressions.length}
              </span>
            </div>

            {/* Current Progression Target */}
            <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold">{currentProgression.name}</div>
                <div className="text-xs font-semibold text-emerald-500 tabular-nums shrink-0">
                  Goal: {currentProgression.targetValue}
                  {unit} × {currentProgression.targetSets}
                </div>
              </div>
              <p className="text-xs text-[var(--text-muted)]">{currentProgression.tip}</p>

              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-[var(--text-muted)]">
                    Best: <strong className="text-[var(--text)]">{bestValue}{unit}</strong>
                  </span>
                  <span className="font-semibold text-emerald-500 tabular-nums">{progressPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Live Hold Stopwatch */}
            {activeSkill.metricType === 'hold' && (
              <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Timer className="w-5 h-5 text-emerald-500" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-[var(--text-muted)] font-semibold">
                      Hold Stopwatch
                    </div>
                    <div className="text-2xl font-bold tabular-nums leading-tight">
                      {stopwatchSeconds}s
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStopwatchRunning((r) => !r)}
                    className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-semibold flex items-center gap-1"
                  >
                    {stopwatchRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" /> Start
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStopwatchRunning(false);
                      setStopwatchSeconds(0);
                    }}
                    aria-label="Reset stopwatch"
                    className="p-2 rounded-lg bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  {stopwatchSeconds > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStopwatchRunning(false);
                        void handleLogSet(stopwatchSeconds);
                        setStopwatchSeconds(0);
                      }}
                      className="px-3 py-2 rounded-lg border border-emerald-500/50 text-emerald-500 text-xs font-semibold hover:bg-emerald-500/10"
                    >
                      Save {stopwatchSeconds}s
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Manual Log Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleLogSet(Number(valueInput));
              }}
              className="grid grid-cols-[1fr_1fr_auto] gap-2"
            >
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
              />
              <input
                type="number"
                min="1"
                placeholder={activeSkill.metricType === 'hold' ? 'Seconds held' : 'Reps'}
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-semibold"
              >
                Log Set
              </button>
            </form>

            {/* Recent Practice Logs */}
            {progressionLogs.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Recent Practice ({currentProgression.name})
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {progressionLogs.map((log) => (
                    <div
                      key={log.date}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-xs"
                    >
                      <span className="font-semibold text-[var(--text-muted)]">
                        {formatDateShort(log.date)}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {log.sets.map((s) => (
                          <span
                            key={s.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--surface-muted)] font-semibold tabular-nums"
                          >
                            {s.value}
                            {unit}
                            <button
                              type="button"
                              onClick={() => void handleDeleteSet(log.date, s.id)}
                              aria-label="Delete practice set"
                              className="text-[var(--text-muted)] hover:text-rose-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Complete & Advance Button */}
            <button
              type="button"
              onClick={() => void handleAdvanceProgression()}
              className="w-full py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-500 hover:text-slate-950 text-sm font-semibold transition flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {activeRecord.currentProgressionIndex < activeSkill.progressions.length - 1
                ? 'Achieved! Move to Next Progression'
                : activeSkillMastered
                ? 'Skill Mastered! Choose Next Skill Below'
                : 'Mark Skill Mastered'}
            </button>

            {/* Next Recommended Skills after this one */}
            {nextSuggestedSkills.length > 0 && (
              <div className="pt-2 border-t border-[var(--border)] space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-emerald-500" />
                  Next Skills Unlocked After {activeSkill.name}
                </div>
                <div className="flex flex-wrap gap-2">
                  {nextSuggestedSkills.map((ns) => (
                    <button
                      key={ns.id}
                      type="button"
                      onClick={() => void handleSetActiveSkill(ns.id)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-emerald-500/50 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <span>{ns.name}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${DIFFICULTY_STYLES[ns.difficulty]}`}
                      >
                        {ns.difficulty}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Progression Ladder */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Progression Ladder ({activeSkill.progressions.length} Steps)
            </h4>
            {activeSkill.progressions.map((prog, idx) => {
              const completed = activeRecord.completedProgressionIds.includes(prog.id);
              const isCurrent = idx === activeRecord.currentProgressionIndex;
              return (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => void handleSelectProgression(idx)}
                  className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-2 ${
                    isCurrent
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-[var(--border)] bg-[var(--bg)] hover:border-emerald-500/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Circle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isCurrent ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {idx + 1}. {prog.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Target: {prog.targetValue}
                        {activeSkill.metricType === 'hold' ? 's' : ' reps'} × {prog.targetSets}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Skill Switcher Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)] px-1">
            All Calisthenics Skills
          </h3>
          <div className="flex gap-1.5 overflow-x-auto">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(diff)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition ${
                  difficultyFilter === diff
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)]'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSkills.map((skill) => {
            const rec = getRecord(skill.id);
            const isActive = skill.id === activeSkill?.id;
            const currentName =
              skill.progressions[rec.currentProgressionIndex]?.name ||
              skill.progressions[0]?.name;
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => void handleSetActiveSkill(skill.id)}
                className={`text-left rounded-2xl border p-4 transition ${
                  isActive
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-bold truncate">{skill.name}</div>
                  {isActive ? (
                    <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                      Active
                    </span>
                  ) : (
                    <span
                      className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${DIFFICULTY_STYLES[skill.difficulty]}`}
                    >
                      {skill.difficulty}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {skill.category} · {skill.progressions.length} steps
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1.5 truncate">
                  Current: {currentName}
                </div>
                <div className="text-[11px] font-medium text-emerald-500 mt-1 tabular-nums">
                  {rec.completedProgressionIds.length} / {skill.progressions.length} mastered
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
