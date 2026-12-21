import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Cloud,
  Download,
  Dumbbell,
  Flame,
  HardDrive,
  ListChecks,
  LogOut,
  Moon,
  Sun,
  Timer,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { DEFAULT_EXERCISES } from './data/exercises';
import { DEFAULT_SKILLS } from './data/calisthenicsSkills';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import {
  DEFAULT_SETTINGS,
  deleteRoutine,
  deleteWorkout,
  importBackupData,
  saveBodyMetric,
  saveCustomExercise,
  saveCustomSkill,
  saveProfileSettings,
  saveRoutine,
  saveSkillProgress,
  saveWorkout,
  subscribeUserData,
} from './lib/storage';
import { getTodayKey, makeId } from './utils/workout';
import type {
  AppTab,
  BodyMetricEntry,
  CalisthenicsSkill,
  Exercise,
  ProfileSettings,
  Routine,
  SkillProgressRecord,
  WorkoutSession,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { WorkoutLogger } from './components/WorkoutLogger';
import { HistoryView } from './components/HistoryView';
import { ProgressView } from './components/ProgressView';
import { SkillsView } from './components/SkillsView';
import { RoutinesView } from './components/RoutinesView';
import { ExercisesView } from './components/ExercisesView';
import { RestTimer } from './components/RestTimer';

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'Workout', icon: Dumbbell },
  { id: 'history', label: 'History', icon: Calendar },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'skills', label: 'Skills', icon: Flame },
  { id: 'routines', label: 'Routines', icon: ListChecks },
  { id: 'exercises', label: 'Exercises', icon: TrendingUp },
];

export const App: React.FC = () => {
  const { user, loading, isCloudMode, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [tab, setTab] = useState<AppTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayKey());
  const [workouts, setWorkouts] = useState<Record<string, WorkoutSession>>({});
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [customExercises, setCustomExercises] = useState<Exercise[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<Record<string, BodyMetricEntry>>({});
  const [settings, setSettings] = useState<ProfileSettings>(DEFAULT_SETTINGS);
  const [skillProgress, setSkillProgress] = useState<Record<string, SkillProgressRecord>>({});
  const [customSkills, setCustomSkills] = useState<CalisthenicsSkill[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  // Rest timer state
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) {
      setWorkouts({});
      setRoutines([]);
      setCustomExercises([]);
      setBodyMetrics({});
      setSettings(DEFAULT_SETTINGS);
      setSkillProgress({});
      setCustomSkills([]);
      return;
    }
    return subscribeUserData(user, {
      onWorkouts: setWorkouts,
      onRoutines: setRoutines,
      onCustomExercises: setCustomExercises,
      onBodyMetrics: setBodyMetrics,
      onSettings: setSettings,
      onSkillProgress: setSkillProgress,
      onCustomSkills: setCustomSkills,
    });
  }, [user]);

  const allExercises = useMemo(() => {
    return [...DEFAULT_EXERCISES, ...customExercises];
  }, [customExercises]);

  const allSkills = useMemo(() => {
    return [...DEFAULT_SKILLS, ...customSkills];
  }, [customSkills]);

  const handleSaveWorkout = (session: WorkoutSession) => {
    if (!user) return;
    setWorkouts((prev) => ({ ...prev, [session.date]: session }));
    void saveWorkout(user, session);
  };

  const handleDeleteWorkout = (date: string) => {
    if (!user) return;
    setWorkouts((prev) => {
      const next = { ...prev };
      delete next[date];
      return next;
    });
    void deleteWorkout(user, date);
  };

  const handleSaveRoutine = async (routine: Routine) => {
    if (!user) return;
    setRoutines((prev) => {
      const idx = prev.findIndex((r) => r.id === routine.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = routine;
        return next;
      }
      return [...prev, routine];
    });
    await saveRoutine(user, routine);
  };

  const handleDeleteRoutine = async (routineId: string) => {
    if (!user) return;
    setRoutines((prev) => prev.filter((r) => r.id !== routineId));
    await deleteRoutine(user, routineId);
  };

  const handleStartRoutine = (routine: Routine) => {
    if (!user) return;
    const session: WorkoutSession = {
      date: selectedDate,
      title: routine.name,
      exercises: routine.exercises.map((tpl) => ({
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
      })),
      updatedAt: new Date().toISOString(),
    };
    handleSaveWorkout(session);
    setTab('today');
  };

  const handleCreateCustomExercise = async (exercise: Exercise) => {
    if (!user) return;
    setCustomExercises((prev) => [...prev, exercise]);
    await saveCustomExercise(user, exercise);
  };

  const handleSaveBodyMetric = async (entry: BodyMetricEntry) => {
    if (!user) return;
    setBodyMetrics((prev) => ({ ...prev, [entry.date]: entry }));
    await saveBodyMetric(user, entry);
  };

  const handleSaveSettings = async (next: ProfileSettings) => {
    if (!user) return;
    setSettings(next);
    await saveProfileSettings(user, next);
  };

  const handleSaveSkillProgress = async (record: SkillProgressRecord) => {
    if (!user) return;
    setSkillProgress((prev) => ({ ...prev, [record.skillId]: record }));
    await saveSkillProgress(user, record);
  };

  const handleSaveCustomSkill = async (skill: CalisthenicsSkill) => {
    if (!user) return;
    setCustomSkills((prev) => [...prev, skill]);
    await saveCustomSkill(user, skill);
  };

  const handleStartRestTimer = () => {
    setTimerSeconds(90);
    setTimerRunning(true);
    setTimerOpen(true);
  };

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workouts,
      routines,
      customExercises,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ironlog-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text) as {
        workouts?: Record<string, WorkoutSession>;
        routines?: Routine[];
        customExercises?: Exercise[];
      };
      await importBackupData(user, data);
      if (data.workouts) setWorkouts(data.workouts);
      if (data.routines) setRoutines(data.routines);
      if (data.customExercises) setCustomExercises(data.customExercises);
      alert('Backup imported successfully!');
    } catch {
      alert('Could not read backup file. Please select a valid IronLog JSON backup.');
    } finally {
      e.target.value = '';
      setMenuOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--text-muted)] text-sm">
        Loading IronLog...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center">
              <Dumbbell className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <div className="text-sm font-bold leading-none">IronLog</div>
              <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)] mt-0.5">
                {isCloudMode ? (
                  <>
                    <Cloud className="w-3 h-3 text-emerald-500" />
                    <span>Synced</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3 h-3 text-amber-500" />
                    <span>Local</span>
                  </>
                )}
                <span>· kg</span>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                  tab === id
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-1.5 relative">
            <button
              type="button"
              onClick={() => {
                setTimerOpen((v) => !v);
                if (!timerOpen && timerSeconds === 0) setTimerSeconds(90);
              }}
              aria-label="Rest timer"
              className={`p-2 rounded-xl border transition ${
                timerOpen
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Timer className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="p-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)] transition"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="px-2.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold hover:border-emerald-500/40 transition max-w-[7rem] truncate"
              title={user.email}
            >
              {user.email.split('@')[0]}
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-1.5 space-y-0.5">
                  <div className="px-3 py-2 border-b border-[var(--border)] mb-1">
                    <div className="text-[11px] text-[var(--text-muted)]">Signed in as</div>
                    <div className="text-xs font-semibold truncate">{user.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 hover:bg-[var(--surface-muted)] text-left"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Backup (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 hover:bg-[var(--surface-muted)] text-left"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import Backup (.json)
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void signOut();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 text-rose-500 hover:bg-rose-500/10 text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-28 md:pb-12">
        {tab === 'today' && (
          <WorkoutLogger
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            workouts={workouts}
            routines={routines}
            exercises={allExercises}
            onSaveWorkout={handleSaveWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onCreateCustomExercise={handleCreateCustomExercise}
            onStartRestTimer={handleStartRestTimer}
          />
        )}

        {tab === 'history' && (
          <HistoryView
            workouts={workouts}
            onOpenDate={(date) => {
              setSelectedDate(date);
              setTab('today');
            }}
          />
        )}

        {tab === 'progress' && (
          <ProgressView
            workouts={workouts}
            bodyMetrics={bodyMetrics}
            settings={settings}
            onSaveBodyMetric={handleSaveBodyMetric}
            onSaveSettings={handleSaveSettings}
            onOpenWorkoutDate={(date) => {
              setSelectedDate(date);
              setTab('today');
            }}
          />
        )}

        {tab === 'skills' && (
          <SkillsView
            skills={allSkills}
            skillProgress={skillProgress}
            settings={settings}
            workouts={workouts}
            bodyMetrics={bodyMetrics}
            onSaveSkillProgress={handleSaveSkillProgress}
            onSaveCustomSkill={handleSaveCustomSkill}
            onSaveSettings={handleSaveSettings}
          />
        )}

        {tab === 'routines' && (
          <RoutinesView
            routines={routines}
            exercises={allExercises}
            onSaveRoutine={handleSaveRoutine}
            onDeleteRoutine={handleDeleteRoutine}
            onStartRoutine={handleStartRoutine}
            onCreateCustomExercise={handleCreateCustomExercise}
          />
        )}

        {tab === 'exercises' && (
          <ExercisesView
            exercises={allExercises}
            workouts={workouts}
            onCreateCustomExercise={handleCreateCustomExercise}
          />
        )}
      </main>

      {/* Rest Timer */}
      {timerOpen && (
        <RestTimer
          secondsLeft={timerSeconds}
          running={timerRunning}
          onTick={() =>
            setTimerSeconds((prev) => {
              if (prev <= 1) {
                setTimerRunning(false);
                return 0;
              }
              return prev - 1;
            })
          }
          onToggle={() => {
            if (timerSeconds === 0) {
              setTimerSeconds(90);
              setTimerRunning(true);
            } else {
              setTimerRunning((r) => !r);
            }
          }}
          onAddSeconds={(delta) => setTimerSeconds((prev) => prev + delta)}
          onSetPreset={(seconds) => {
            setTimerSeconds(seconds);
            setTimerRunning(true);
          }}
          onClose={() => {
            setTimerRunning(false);
            setTimerOpen(false);
          }}
        />
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md pb-safe">
        <div className="grid grid-cols-6 h-14">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition ${
                  active ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'stroke-[2.5]' : ''}`} />
                <span className="truncate max-w-full px-0.5">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default App;
