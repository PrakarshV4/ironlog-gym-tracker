export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Legs'
  | 'Core'
  | 'Cardio';

export type Equipment =
  | 'Barbell'
  | 'Dumbbell'
  | 'Machine'
  | 'Cable'
  | 'Bodyweight'
  | 'Kettlebell'
  | 'EZ Bar'
  | 'Smith Machine';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  isCustom?: boolean;
}

export interface WorkoutSet {
  id: string;
  weightKg: number | '';
  reps: number | '';
  completed: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  sets: WorkoutSet[];
  note?: string;
}

export interface WorkoutSession {
  date: string; // YYYY-MM-DD
  title: string;
  exercises: WorkoutExercise[];
  updatedAt: string;
}

export interface RoutineExerciseTemplate {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  defaultSets: number;
}

export interface Routine {
  id: string;
  name: string;
  exercises: RoutineExerciseTemplate[];
}

export interface AuthUser {
  uid: string;
  email: string;
  mode: 'firebase' | 'local';
}

export type AppTab = 'today' | 'history' | 'progress' | 'skills' | 'routines' | 'exercises';

export type ThemeMode = 'dark' | 'light';

export interface BodyMetricEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface ProfileSettings {
  heightCm: number | '';
  weeklyGoalDays: number;
  activeSkillId?: string;
}

export type SkillMetricType = 'hold' | 'reps';
export type SkillDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type SkillCategory = 'Balance' | 'Push' | 'Pull' | 'Core' | 'Legs';

export interface SkillProgression {
  id: string;
  name: string;
  targetValue: number; // seconds for hold, count for reps
  targetSets: number;
  tip: string;
}

export interface CalisthenicsSkill {
  id: string;
  name: string;
  metricType: SkillMetricType;
  difficulty: SkillDifficulty;
  category: SkillCategory;
  description: string;
  progressions: SkillProgression[];
  nextSkillIds?: string[];
  isCustom?: boolean;
}

export interface SkillPracticeSet {
  id: string;
  value: number; // seconds or reps
}

export interface SkillLogEntry {
  date: string; // YYYY-MM-DD
  progressionId: string;
  sets: SkillPracticeSet[];
  note?: string;
}

export interface SkillProgressRecord {
  skillId: string;
  currentProgressionIndex: number;
  completedProgressionIds: string[];
  logs: SkillLogEntry[];
}

