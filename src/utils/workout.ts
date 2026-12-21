import type { WorkoutSession, WorkoutSet } from '../types';

export function makeId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateLong(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateShort(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

export function shiftDate(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function calcSetVolume(set: WorkoutSet): number {
  const w = Number(set.weightKg) || 0;
  const r = Number(set.reps) || 0;
  return w * r;
}

export function calcSessionVolume(session: WorkoutSession | undefined): number {
  if (!session) return 0;
  let total = 0;
  for (const ex of session.exercises) {
    for (const s of ex.sets) {
      total += calcSetVolume(s);
    }
  }
  return Math.round(total);
}

export function calcSessionCompletedSets(session: WorkoutSession | undefined): {
  done: number;
  total: number;
} {
  if (!session) return { done: 0, total: 0 };
  let done = 0;
  let total = 0;
  for (const ex of session.exercises) {
    for (const s of ex.sets) {
      total += 1;
      if (s.completed) done += 1;
    }
  }
  return { done, total };
}

export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export interface LastPerformance {
  date: string;
  sets: { weightKg: number; reps: number }[];
}

export function getLastPerformance(
  workouts: Record<string, WorkoutSession>,
  exerciseId: string,
  beforeDate: string
): LastPerformance | null {
  const dates = Object.keys(workouts)
    .filter((d) => d < beforeDate)
    .sort((a, b) => b.localeCompare(a));

  for (const date of dates) {
    const session = workouts[date];
    const match = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (match) {
      const validSets = match.sets
        .filter((s) => s.weightKg !== '' || s.reps !== '')
        .map((s) => ({
          weightKg: Number(s.weightKg) || 0,
          reps: Number(s.reps) || 0,
        }));
      if (validSets.length > 0) {
        return { date, sets: validSets };
      }
    }
  }
  return null;
}

export interface ExerciseHistoryEntry {
  date: string;
  sets: { weightKg: number; reps: number }[];
  maxWeight: number;
  volume: number;
  best1RM: number;
}

export function getExerciseHistory(
  workouts: Record<string, WorkoutSession>,
  exerciseId: string
): ExerciseHistoryEntry[] {
  const dates = Object.keys(workouts).sort((a, b) => a.localeCompare(b));
  const entries: ExerciseHistoryEntry[] = [];

  for (const date of dates) {
    const match = workouts[date].exercises.find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    const validSets = match.sets
      .filter((s) => s.weightKg !== '' || s.reps !== '')
      .map((s) => ({
        weightKg: Number(s.weightKg) || 0,
        reps: Number(s.reps) || 0,
      }));
    if (validSets.length === 0) continue;

    let maxWeight = 0;
    let volume = 0;
    let best1RM = 0;
    for (const s of validSets) {
      if (s.weightKg > maxWeight) maxWeight = s.weightKg;
      volume += s.weightKg * s.reps;
      const e1rm = estimate1RM(s.weightKg, s.reps);
      if (e1rm > best1RM) best1RM = e1rm;
    }

    entries.push({
      date,
      sets: validSets,
      maxWeight,
      volume: Math.round(volume),
      best1RM,
    });
  }

  return entries;
}

export type WorkoutVerdictType = 'pr' | 'better' | 'maintained' | 'lighter' | 'first';

export interface ExerciseComparison {
  exerciseId: string;
  exerciseName: string;
  currentVolume: number;
  previousVolume: number;
  currentMaxWeight: number;
  previousMaxWeight: number;
  volumeDeltaPct: number;
  status: 'pr' | 'better' | 'maintained' | 'lighter';
}

export interface WorkoutComparison {
  currentDate: string;
  previousDate: string | null;
  currentVolume: number;
  previousVolume: number;
  volumeDeltaPct: number | null;
  prCount: number;
  verdict: WorkoutVerdictType;
  verdictLabel: string;
  verdictSummary: string;
  exerciseDiffs: ExerciseComparison[];
}

export function compareWorkoutToPrevious(
  workouts: Record<string, WorkoutSession>,
  dateKey: string
): WorkoutComparison | null {
  const session = workouts[dateKey];
  if (!session || session.exercises.length === 0) return null;

  const currentVolume = calcSessionVolume(session);
  const currentIds = new Set(session.exercises.map((e) => e.exerciseId));

  // Find the most recent previous workout with the same title or at least one shared exercise
  const prevDates = Object.keys(workouts)
    .filter((d) => d < dateKey && workouts[d].exercises.length > 0)
    .sort((a, b) => b.localeCompare(a));

  let previousSession: WorkoutSession | null = null;
  for (const d of prevDates) {
    const candidate = workouts[d];
    const sameTitle =
      candidate.title.trim().toLowerCase() === session.title.trim().toLowerCase() &&
      session.title.trim().length > 0;
    const shared = candidate.exercises.some((e) => currentIds.has(e.exerciseId));
    if (sameTitle || shared) {
      previousSession = candidate;
      break;
    }
  }

  let prCount = 0;
  const exerciseDiffs: ExerciseComparison[] = [];

  for (const ex of session.exercises) {
    const currMax = ex.sets.reduce((m, s) => Math.max(m, Number(s.weightKg) || 0), 0);
    const currVol = Math.round(ex.sets.reduce((sum, s) => sum + calcSetVolume(s), 0));

    // Check historical best before this date
    const priorHistory = getExerciseHistory(
      Object.fromEntries(Object.entries(workouts).filter(([d]) => d < dateKey)),
      ex.exerciseId
    );
    const allTimeBestWeight = priorHistory.reduce((m, h) => Math.max(m, h.maxWeight), 0);
    const isPR = currMax > 0 && priorHistory.length > 0 && currMax > allTimeBestWeight;
    if (isPR) prCount += 1;

    const prevEx = previousSession?.exercises.find((e) => e.exerciseId === ex.exerciseId);
    if (!prevEx) continue;

    const prevMax = prevEx.sets.reduce((m, s) => Math.max(m, Number(s.weightKg) || 0), 0);
    const prevVol = Math.round(prevEx.sets.reduce((sum, s) => sum + calcSetVolume(s), 0));
    if (currVol === 0 && prevVol === 0) continue;

    const deltaPct = prevVol > 0 ? Math.round(((currVol - prevVol) / prevVol) * 100) : 100;
    let status: ExerciseComparison['status'] = 'maintained';
    if (isPR) status = 'pr';
    else if (currVol > prevVol || currMax > prevMax) status = 'better';
    else if (currVol < prevVol) status = 'lighter';

    exerciseDiffs.push({
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      currentVolume: currVol,
      previousVolume: prevVol,
      currentMaxWeight: currMax,
      previousMaxWeight: prevMax,
      volumeDeltaPct: deltaPct,
      status,
    });
  }

  if (!previousSession) {
    return {
      currentDate: dateKey,
      previousDate: null,
      currentVolume,
      previousVolume: 0,
      volumeDeltaPct: null,
      prCount,
      verdict: 'first',
      verdictLabel: 'Baseline Logged',
      verdictSummary: 'First time logging this session. Next time we’ll compare your growth automatically.',
      exerciseDiffs,
    };
  }

  const previousVolume = calcSessionVolume(previousSession);
  const volumeDeltaPct =
    previousVolume > 0 ? Math.round(((currentVolume - previousVolume) / previousVolume) * 100) : null;

  let verdict: WorkoutVerdictType = 'maintained';
  let verdictLabel = 'Solid Maintenance';
  let verdictSummary = 'You matched your previous session. Consistent work builds strength.';

  if (prCount > 0) {
    verdict = 'pr';
    verdictLabel = `${prCount} New ${prCount === 1 ? 'PR' : 'PRs'} Hit!`;
    verdictSummary =
      volumeDeltaPct !== null && volumeDeltaPct >= 0
        ? `Heavier lifts AND +${volumeDeltaPct}% volume vs ${formatDateShort(previousSession.date)}. Great session!`
        : `You hit a personal best weight vs ${formatDateShort(previousSession.date)}. Strong progress!`;
  } else if (
    (volumeDeltaPct !== null && volumeDeltaPct >= 2) ||
    exerciseDiffs.some((d) => d.status === 'better')
  ) {
    verdict = 'better';
    verdictLabel = 'Better Than Last Time';
    verdictSummary = `Total volume ${volumeDeltaPct !== null && volumeDeltaPct >= 0 ? `+${volumeDeltaPct}%` : ''} vs ${formatDateShort(previousSession.date)}. Clear progressive overload.`;
  } else if (volumeDeltaPct !== null && volumeDeltaPct <= -5) {
    verdict = 'lighter';
    verdictLabel = 'Lighter / Recovery Day';
    verdictSummary = `Volume was ${volumeDeltaPct}% vs ${formatDateShort(previousSession.date)}. Totally fine if recovering or still logging.`;
  }

  return {
    currentDate: dateKey,
    previousDate: previousSession.date,
    currentVolume,
    previousVolume,
    volumeDeltaPct,
    prCount,
    verdict,
    verdictLabel,
    verdictSummary,
    exerciseDiffs,
  };
}

export interface PeriodStats {
  workoutsCount: number;
  totalVolume: number;
  totalSets: number;
  muscleSets: Record<string, number>;
}

export function getPeriodStats(
  workouts: Record<string, WorkoutSession>,
  startDateKey: string,
  endDateKey: string
): PeriodStats {
  let workoutsCount = 0;
  let totalVolume = 0;
  let totalSets = 0;
  const muscleSets: Record<string, number> = {};

  for (const [date, session] of Object.entries(workouts)) {
    if (date < startDateKey || date > endDateKey || session.exercises.length === 0) continue;
    workoutsCount += 1;
    totalVolume += calcSessionVolume(session);
    for (const ex of session.exercises) {
      const setsCount = ex.sets.filter((s) => s.completed || s.weightKg !== '' || s.reps !== '').length;
      totalSets += setsCount;
      muscleSets[ex.muscleGroup] = (muscleSets[ex.muscleGroup] || 0) + setsCount;
    }
  }

  return { workoutsCount, totalVolume: Math.round(totalVolume), totalSets, muscleSets };
}

export function getWeekBounds(dateKey: string): { start: string; end: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Sun
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = shiftDate(dateKey, diffToMonday);
  const end = shiftDate(start, 6);
  return { start, end };
}

export function getMonthBounds(dateKey: string): { start: string; end: string } {
  const [y, m] = dateKey.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return {
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function calcBMI(weightKg: number, heightCm: number): {
  bmi: number;
  category: string;
  colorClass: string;
} | null {
  if (!weightKg || !heightCm || heightCm <= 0) return null;
  const meters = heightCm / 100;
  const bmi = Math.round((weightKg / (meters * meters)) * 10) / 10;
  if (bmi < 18.5) return { bmi, category: 'Underweight', colorClass: 'text-sky-500' };
  if (bmi < 25) return { bmi, category: 'Normal', colorClass: 'text-emerald-500' };
  if (bmi < 30) return { bmi, category: 'Overweight', colorClass: 'text-amber-500' };
  return { bmi, category: 'Obese', colorClass: 'text-rose-500' };
}

