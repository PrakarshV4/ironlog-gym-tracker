import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { DEFAULT_ROUTINES } from '../data/defaultRoutines';
import type {
  AuthUser,
  BodyMetricEntry,
  CalisthenicsSkill,
  Exercise,
  ProfileSettings,
  Routine,
  SkillProgressRecord,
  WorkoutSession,
} from '../types';

type LocalKind =
  | 'workouts'
  | 'routines'
  | 'customExercises'
  | 'bodyMetrics'
  | 'settings'
  | 'skillProgress'
  | 'customSkills';

const localKey = (uid: string, kind: LocalKind) => `ironlog:${uid}:${kind}`;

function readLocal<T>(uid: string, kind: LocalKind, fallback: T): T {
  try {
    const raw = localStorage.getItem(localKey(uid, kind));
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(uid: string, kind: LocalKind, value: T): void {
  localStorage.setItem(localKey(uid, kind), JSON.stringify(value));
}

export const DEFAULT_SETTINGS: ProfileSettings = {
  heightCm: '',
  weeklyGoalDays: 4,
  activeSkillId: 'frog-stand',
};

export interface DataHandlers {
  onWorkouts: (workouts: Record<string, WorkoutSession>) => void;
  onRoutines: (routines: Routine[]) => void;
  onCustomExercises: (exercises: Exercise[]) => void;
  onBodyMetrics: (metrics: Record<string, BodyMetricEntry>) => void;
  onSettings: (settings: ProfileSettings) => void;
  onSkillProgress: (progress: Record<string, SkillProgressRecord>) => void;
  onCustomSkills: (skills: CalisthenicsSkill[]) => void;
}

export function subscribeUserData(user: AuthUser, handlers: DataHandlers): Unsubscribe {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    const unsubWorkouts = onSnapshot(
      collection(db, 'users', user.uid, 'workouts'),
      (snap) => {
        const next: Record<string, WorkoutSession> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as WorkoutSession;
          next[data.date || docSnap.id] = data;
        });
        handlers.onWorkouts(next);
      }
    );

    const unsubRoutines = onSnapshot(
      collection(db, 'users', user.uid, 'routines'),
      (snap) => {
        if (snap.empty) {
          handlers.onRoutines(DEFAULT_ROUTINES);
          return;
        }
        const next: Routine[] = [];
        snap.forEach((docSnap) => next.push(docSnap.data() as Routine));
        handlers.onRoutines(next);
      }
    );

    const unsubCustom = onSnapshot(
      collection(db, 'users', user.uid, 'customExercises'),
      (snap) => {
        const next: Exercise[] = [];
        snap.forEach((docSnap) => next.push(docSnap.data() as Exercise));
        handlers.onCustomExercises(next);
      }
    );

    const unsubMetrics = onSnapshot(
      collection(db, 'users', user.uid, 'bodyMetrics'),
      (snap) => {
        const next: Record<string, BodyMetricEntry> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as BodyMetricEntry;
          next[data.date || docSnap.id] = data;
        });
        handlers.onBodyMetrics(next);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'users', user.uid, 'settings', 'profile'),
      (docSnap) => {
        if (docSnap.exists()) {
          handlers.onSettings({ ...DEFAULT_SETTINGS, ...(docSnap.data() as Partial<ProfileSettings>) });
        } else {
          handlers.onSettings(DEFAULT_SETTINGS);
        }
      }
    );

    const unsubSkills = onSnapshot(
      collection(db, 'users', user.uid, 'skills'),
      (snap) => {
        const next: Record<string, SkillProgressRecord> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as SkillProgressRecord;
          next[data.skillId || docSnap.id] = data;
        });
        handlers.onSkillProgress(next);
      }
    );

    const unsubCustomSkills = onSnapshot(
      collection(db, 'users', user.uid, 'customSkills'),
      (snap) => {
        const next: CalisthenicsSkill[] = [];
        snap.forEach((docSnap) => next.push(docSnap.data() as CalisthenicsSkill));
        handlers.onCustomSkills(next);
      }
    );

    return () => {
      unsubWorkouts();
      unsubRoutines();
      unsubCustom();
      unsubMetrics();
      unsubSettings();
      unsubSkills();
      unsubCustomSkills();
    };
  }

  // Local mode
  handlers.onWorkouts(readLocal<Record<string, WorkoutSession>>(user.uid, 'workouts', {}));
  handlers.onRoutines(readLocal<Routine[]>(user.uid, 'routines', DEFAULT_ROUTINES));
  handlers.onCustomExercises(readLocal<Exercise[]>(user.uid, 'customExercises', []));
  handlers.onBodyMetrics(readLocal<Record<string, BodyMetricEntry>>(user.uid, 'bodyMetrics', {}));
  handlers.onSettings({
    ...DEFAULT_SETTINGS,
    ...readLocal<Partial<ProfileSettings>>(user.uid, 'settings', {}),
  });
  handlers.onSkillProgress(readLocal<Record<string, SkillProgressRecord>>(user.uid, 'skillProgress', {}));
  handlers.onCustomSkills(readLocal<CalisthenicsSkill[]>(user.uid, 'customSkills', []));
  return () => {};
}

export async function saveWorkout(user: AuthUser, session: WorkoutSession): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid, 'workouts', session.date), session);
    return;
  }
  const current = readLocal<Record<string, WorkoutSession>>(user.uid, 'workouts', {});
  current[session.date] = session;
  writeLocal(user.uid, 'workouts', current);
}

export async function deleteWorkout(user: AuthUser, date: string): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'users', user.uid, 'workouts', date));
    return;
  }
  const current = readLocal<Record<string, WorkoutSession>>(user.uid, 'workouts', {});
  delete current[date];
  writeLocal(user.uid, 'workouts', current);
}

export async function saveRoutine(user: AuthUser, routine: Routine): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid, 'routines', routine.id), routine);
    return;
  }
  const current = readLocal<Routine[]>(user.uid, 'routines', DEFAULT_ROUTINES);
  const idx = current.findIndex((r) => r.id === routine.id);
  if (idx >= 0) current[idx] = routine;
  else current.push(routine);
  writeLocal(user.uid, 'routines', current);
}

export async function deleteRoutine(user: AuthUser, routineId: string): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'users', user.uid, 'routines', routineId));
    return;
  }
  const current = readLocal<Routine[]>(user.uid, 'routines', DEFAULT_ROUTINES);
  writeLocal(
    user.uid,
    'routines',
    current.filter((r) => r.id !== routineId)
  );
}

export async function saveCustomExercise(user: AuthUser, exercise: Exercise): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid, 'customExercises', exercise.id), exercise);
    return;
  }
  const current = readLocal<Exercise[]>(user.uid, 'customExercises', []);
  const idx = current.findIndex((e) => e.id === exercise.id);
  if (idx >= 0) current[idx] = exercise;
  else current.push(exercise);
  writeLocal(user.uid, 'customExercises', current);
}

export async function importBackupData(
  user: AuthUser,
  data: {
    workouts?: Record<string, WorkoutSession>;
    routines?: Routine[];
    customExercises?: Exercise[];
  }
): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    if (data.workouts) {
      for (const session of Object.values(data.workouts)) {
        batch.set(doc(db, 'users', user.uid, 'workouts', session.date), session);
      }
    }
    if (data.routines) {
      for (const routine of data.routines) {
        batch.set(doc(db, 'users', user.uid, 'routines', routine.id), routine);
      }
    }
    if (data.customExercises) {
      for (const ex of data.customExercises) {
        batch.set(doc(db, 'users', user.uid, 'customExercises', ex.id), ex);
      }
    }
    await batch.commit();
    return;
  }
  if (data.workouts) {
    writeLocal(user.uid, 'workouts', data.workouts);
  }
  if (data.routines) {
    writeLocal(user.uid, 'routines', data.routines);
  }
  if (data.customExercises) {
    writeLocal(user.uid, 'customExercises', data.customExercises);
  }
}

export async function saveBodyMetric(user: AuthUser, entry: BodyMetricEntry): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid, 'bodyMetrics', entry.date), entry);
    return;
  }
  const current = readLocal<Record<string, BodyMetricEntry>>(user.uid, 'bodyMetrics', {});
  current[entry.date] = entry;
  writeLocal(user.uid, 'bodyMetrics', current);
}

export async function saveProfileSettings(
  user: AuthUser,
  settings: ProfileSettings
): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid, 'settings', 'profile'), settings);
    return;
  }
  writeLocal(user.uid, 'settings', settings);
}

export async function saveSkillProgress(
  user: AuthUser,
  record: SkillProgressRecord
): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid, 'skills', record.skillId), record);
    return;
  }
  const current = readLocal<Record<string, SkillProgressRecord>>(user.uid, 'skillProgress', {});
  current[record.skillId] = record;
  writeLocal(user.uid, 'skillProgress', current);
}

export async function saveCustomSkill(
  user: AuthUser,
  skill: CalisthenicsSkill
): Promise<void> {
  if (user.mode === 'firebase' && isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid, 'customSkills', skill.id), skill);
    return;
  }
  const current = readLocal<CalisthenicsSkill[]>(user.uid, 'customSkills', []);
  const idx = current.findIndex((s) => s.id === skill.id);
  if (idx >= 0) current[idx] = skill;
  else current.push(skill);
  writeLocal(user.uid, 'customSkills', current);
}
