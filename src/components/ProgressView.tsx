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
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Minus,
  Scale,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  calcBMI,
  compareWorkoutToPrevious,
  formatDateLong,
  formatDateShort,
  getMonthBounds,
  getPeriodStats,
  getTodayKey,
  getWeekBounds,
  shiftDate,
} from '../utils/workout';
import type { BodyMetricEntry, ProfileSettings, WorkoutSession } from '../types';

interface ProgressViewProps {
  workouts: Record<string, WorkoutSession>;
  bodyMetrics: Record<string, BodyMetricEntry>;
  settings: ProfileSettings;
  onSaveBodyMetric: (entry: BodyMetricEntry) => Promise<void>;
  onSaveSettings: (settings: ProfileSettings) => Promise<void>;
  onOpenWorkoutDate: (date: string) => void;
}

function formatDelta(current: number, previous: number): {
  text: string;
  positive: boolean | null;
} {
  if (previous === 0) {
    return current > 0
      ? { text: 'First logged', positive: true }
      : { text: '—', positive: null };
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) return { text: `+${pct}%`, positive: true };
  if (pct < 0) return { text: `${pct}%`, positive: false };
  return { text: '0%', positive: null };
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  workouts,
  bodyMetrics,
  settings,
  onSaveBodyMetric,
  onSaveSettings,
  onOpenWorkoutDate,
}) => {
  const todayKey = getTodayKey();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [weightInput, setWeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(todayKey);
  const [editingSettings, setEditingSettings] = useState(false);
  const [heightDraft, setHeightDraft] = useState(
    settings.heightCm === '' ? '' : String(settings.heightCm)
  );
  const [goalDraft, setGoalDraft] = useState(String(settings.weeklyGoalDays || 4));

  const { currentStats, previousStats, periodTitle, prevLabel } = useMemo(() => {
    if (period === 'week') {
      const curr = getWeekBounds(todayKey);
      const prev = getWeekBounds(shiftDate(curr.start, -1));
      return {
        currentStats: getPeriodStats(workouts, curr.start, curr.end),
        previousStats: getPeriodStats(workouts, prev.start, prev.end),
        periodTitle: 'This Week',
        prevLabel: 'last week',
      };
    }
    const curr = getMonthBounds(todayKey);
    const prevAnchor = shiftDate(curr.start, -1);
    const prev = getMonthBounds(prevAnchor);
    return {
      currentStats: getPeriodStats(workouts, curr.start, curr.end),
      previousStats: getPeriodStats(workouts, prev.start, prev.end),
      periodTitle: 'This Month',
      prevLabel: 'last month',
    };
  }, [workouts, period, todayKey]);

  const latestWorkoutDate = useMemo(() => {
    return (
      Object.keys(workouts)
        .filter((d) => workouts[d].exercises.length > 0)
        .sort((a, b) => b.localeCompare(a))[0] || null
    );
  }, [workouts]);

  const latestComparison = useMemo(() => {
    if (!latestWorkoutDate) return null;
    return compareWorkoutToPrevious(workouts, latestWorkoutDate);
  }, [workouts, latestWorkoutDate]);

  const volumeDelta = formatDelta(currentStats.totalVolume, previousStats.totalVolume);
  const setsDelta = formatDelta(currentStats.totalSets, previousStats.totalSets);
  const workoutsDelta = currentStats.workoutsCount - previousStats.workoutsCount;

  const muscleEntries = useMemo(() => {
    return Object.entries(currentStats.muscleSets).sort((a, b) => b[1] - a[1]);
  }, [currentStats.muscleSets]);
  const maxMuscleSets = muscleEntries.reduce((m, [, count]) => Math.max(m, count), 1);

  const sortedMetrics = useMemo(() => {
    return Object.values(bodyMetrics).sort((a, b) => a.date.localeCompare(b.date));
  }, [bodyMetrics]);
  const latestMetric = sortedMetrics[sortedMetrics.length - 1] || null;
  const bmiInfo =
    latestMetric && settings.heightCm
      ? calcBMI(latestMetric.weightKg, Number(settings.heightCm))
      : null;

  const weeklyGoalPct = Math.min(
    100,
    Math.round((currentStats.workoutsCount / Math.max(1, settings.weeklyGoalDays || 4)) * 100)
  );

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weightInput);
    if (!w || w <= 0) return;
    await onSaveBodyMetric({ date: weightDate, weightKg: Math.round(w * 10) / 10 });
    setWeightInput('');
  };

  const handleSaveGoalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = heightDraft.trim() === '' ? '' : Number(heightDraft);
    const g = Math.min(7, Math.max(1, Number(goalDraft) || 4));
    await onSaveSettings({
      ...settings,
      heightCm: h === '' || Number.isNaN(h) ? '' : h,
      weeklyGoalDays: g,
    });
    setEditingSettings(false);
  };

  const weightChartData = sortedMetrics.map((m) => ({
    date: formatDateShort(m.date),
    weightKg: m.weightKg,
  }));

  return (
    <div className="space-y-5">
      {/* Period Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
            Progress &amp; Summary
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            See if your workouts, strength, and body weight are moving forward.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
          <button
            type="button"
            onClick={() => setPeriod('week')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              period === 'week'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            Weekly
          </button>
          <button
            type="button"
            onClick={() => setPeriod('month')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              period === 'month'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      {/* Period KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--text-muted)] font-medium">
            Workouts ({periodTitle})
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold tabular-nums">
              {currentStats.workoutsCount}
              {period === 'week' && (
                <span className="text-sm font-medium text-[var(--text-muted)]">
                  {' '}
                  / {settings.weeklyGoalDays || 4} goal
                </span>
              )}
            </span>
            <span
              className={`text-xs font-semibold ${
                workoutsDelta > 0
                  ? 'text-emerald-500'
                  : workoutsDelta < 0
                  ? 'text-amber-500'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {workoutsDelta > 0 ? `+${workoutsDelta}` : workoutsDelta} vs {prevLabel}
            </span>
          </div>
          {period === 'week' && (
            <div className="mt-3 h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${weeklyGoalPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--text-muted)] font-medium">
            Total Volume ({periodTitle})
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold tabular-nums">
              {currentStats.totalVolume.toLocaleString()} kg
            </span>
            <span
              className={`text-xs font-semibold inline-flex items-center gap-0.5 ${
                volumeDelta.positive === true
                  ? 'text-emerald-500'
                  : volumeDelta.positive === false
                  ? 'text-amber-500'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {volumeDelta.positive === true && <ArrowUpRight className="w-3.5 h-3.5" />}
              {volumeDelta.positive === false && <ArrowDownRight className="w-3.5 h-3.5" />}
              {volumeDelta.text}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Prev: {previousStats.totalVolume.toLocaleString()} kg ({prevLabel})
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--text-muted)] font-medium">
            Sets Completed ({periodTitle})
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold tabular-nums">{currentStats.totalSets}</span>
            <span
              className={`text-xs font-semibold ${
                setsDelta.positive === true
                  ? 'text-emerald-500'
                  : setsDelta.positive === false
                  ? 'text-amber-500'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {setsDelta.text}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Prev: {previousStats.totalSets} sets ({prevLabel})
          </div>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Latest Workout Verdict */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-500" />
              Latest Workout Verdict
            </h3>
            {latestWorkoutDate && (
              <button
                type="button"
                onClick={() => onOpenWorkoutDate(latestWorkoutDate)}
                className="text-xs font-medium text-emerald-500 hover:underline"
              >
                Open {formatDateShort(latestWorkoutDate)}
              </button>
            )}
          </div>

          {!latestComparison ? (
            <p className="text-sm text-[var(--text-muted)] py-4 text-center">
              Log your first workout to see comparisons and progress verdicts here.
            </p>
          ) : (
            <>
              <div
                className={`rounded-xl p-3 border ${
                  latestComparison.verdict === 'pr' || latestComparison.verdict === 'better'
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : latestComparison.verdict === 'lighter'
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-[var(--bg)] border-[var(--border)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{latestComparison.verdictLabel}</span>
                  <span className="text-xs font-semibold tabular-nums text-[var(--text-muted)]">
                    {latestComparison.currentVolume.toLocaleString()} kg
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  {latestComparison.verdictSummary}
                </p>
              </div>

              {latestComparison.exerciseDiffs.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    Exercise Comparison vs{' '}
                    {latestComparison.previousDate
                      ? formatDateShort(latestComparison.previousDate)
                      : 'previous'}
                  </div>
                  <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] overflow-hidden">
                    {latestComparison.exerciseDiffs.map((diff) => (
                      <div
                        key={diff.exerciseId}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs bg-[var(--bg)]"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{diff.exerciseName}</div>
                          <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                            {diff.previousMaxWeight}kg → {diff.currentMaxWeight}kg max
                          </div>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full font-semibold tabular-nums inline-flex items-center gap-0.5 ${
                            diff.status === 'pr'
                              ? 'bg-amber-500/15 text-amber-500'
                              : diff.status === 'better'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : diff.status === 'lighter'
                              ? 'bg-rose-500/10 text-rose-500'
                              : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                          }`}
                        >
                          {diff.status === 'pr' && 'PR'}
                          {diff.status === 'better' && <ArrowUpRight className="w-3 h-3" />}
                          {diff.status === 'lighter' && <ArrowDownRight className="w-3 h-3" />}
                          {diff.status === 'maintained' && <Minus className="w-3 h-3" />}
                          {diff.volumeDeltaPct > 0
                            ? `+${diff.volumeDeltaPct}%`
                            : `${diff.volumeDeltaPct}%`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Muscle Group Balance */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-emerald-500" />
            Muscle Balance ({periodTitle})
          </h3>
          {muscleEntries.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-4 text-center">
              No sets recorded in this {period}.
            </p>
          ) : (
            <div className="space-y-2.5">
              {muscleEntries.map(([group, count]) => (
                <div key={group} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{group}</span>
                    <span className="text-[var(--text-muted)] tabular-nums">{count} sets</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.round((count / maxMuscleSets) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Body Weight & BMI Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-emerald-500" />
              Body Weight &amp; BMI Tracker
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              BMI is a rough baseline — pair it with your lift PRs for true progress.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setHeightDraft(settings.heightCm === '' ? '' : String(settings.heightCm));
              setGoalDraft(String(settings.weeklyGoalDays || 4));
              setEditingSettings((v) => !v);
            }}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-muted)] flex items-center gap-1"
          >
            <Target className="w-3.5 h-3.5" />
            {editingSettings ? 'Close' : 'Height & Goal'}
          </button>
        </div>

        {editingSettings && (
          <form
            onSubmit={handleSaveGoalSettings}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
          >
            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Height (cm)
              </label>
              <input
                type="number"
                min="100"
                max="250"
                placeholder="e.g., 175"
                value={heightDraft}
                onChange={(e) => setHeightDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Weekly Goal (days)
              </label>
              <input
                type="number"
                min="1"
                max="7"
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-semibold"
              >
                Save Settings
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-center">
            <div className="text-[11px] text-[var(--text-muted)]">Current Weight</div>
            <div className="text-xl font-bold mt-1 tabular-nums">
              {latestMetric ? `${latestMetric.weightKg} kg` : '—'}
            </div>
            {latestMetric && (
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                {formatDateLong(latestMetric.date)}
              </div>
            )}
          </div>
          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-center">
            <div className="text-[11px] text-[var(--text-muted)]">Height</div>
            <div className="text-xl font-bold mt-1 tabular-nums">
              {settings.heightCm ? `${settings.heightCm} cm` : 'Set height'}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-center">
            <div className="text-[11px] text-[var(--text-muted)]">BMI</div>
            {bmiInfo ? (
              <>
                <div className="text-xl font-bold mt-1 tabular-nums">{bmiInfo.bmi}</div>
                <div className={`text-[11px] font-semibold ${bmiInfo.colorClass}`}>
                  {bmiInfo.category}
                </div>
              </>
            ) : (
              <div className="text-xs text-[var(--text-muted)] mt-2">
                Add weight &amp; height
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleLogWeight} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
          <input
            type="date"
            value={weightDate}
            onChange={(e) => setWeightDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
          />
          <input
            type="number"
            step="0.1"
            min="20"
            max="300"
            placeholder="Body weight (kg)"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-semibold"
          >
            Log Weight
          </button>
        </form>

        {weightChartData.length >= 2 && (
          <div className="h-52 md:h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={11}
                  domain={['auto', 'auto']}
                  unit=" kg"
                  width={52}
                />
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
                  dataKey="weightKg"
                  name="Body Weight (kg)"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10b981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};
