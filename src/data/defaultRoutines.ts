import type { Routine } from '../types';

export const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'routine-push',
    name: 'Push Day (Chest, Shoulders, Triceps)',
    exercises: [
      { exerciseId: 'barbell-bench-press', exerciseName: 'Barbell Bench Press', muscleGroup: 'Chest', defaultSets: 4 },
      { exerciseId: 'incline-dumbbell-press', exerciseName: 'Incline Dumbbell Press', muscleGroup: 'Chest', defaultSets: 3 },
      { exerciseId: 'seated-dumbbell-shoulder-press', exerciseName: 'Seated Dumbbell Shoulder Press', muscleGroup: 'Shoulders', defaultSets: 3 },
      { exerciseId: 'dumbbell-lateral-raise', exerciseName: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', defaultSets: 3 },
      { exerciseId: 'cable-chest-fly', exerciseName: 'Cable Chest Fly (Mid)', muscleGroup: 'Chest', defaultSets: 3 },
      { exerciseId: 'tricep-rope-pushdown', exerciseName: 'Tricep Rope Pushdown', muscleGroup: 'Triceps', defaultSets: 3 },
    ],
  },
  {
    id: 'routine-pull',
    name: 'Pull Day (Back, Biceps)',
    exercises: [
      { exerciseId: 'lat-pulldown', exerciseName: 'Lat Pulldown (Wide Grip)', muscleGroup: 'Back', defaultSets: 4 },
      { exerciseId: 'barbell-row', exerciseName: 'Barbell Bent-Over Row', muscleGroup: 'Back', defaultSets: 3 },
      { exerciseId: 'seated-cable-row', exerciseName: 'Seated Cable Row', muscleGroup: 'Back', defaultSets: 3 },
      { exerciseId: 'face-pull', exerciseName: 'Cable Face Pull', muscleGroup: 'Shoulders', defaultSets: 3 },
      { exerciseId: 'ez-bar-curl', exerciseName: 'EZ-Bar Curl', muscleGroup: 'Biceps', defaultSets: 3 },
      { exerciseId: 'hammer-curl', exerciseName: 'Hammer Curl', muscleGroup: 'Biceps', defaultSets: 3 },
    ],
  },
  {
    id: 'routine-legs',
    name: 'Leg Day (Quads, Hamstrings, Calves)',
    exercises: [
      { exerciseId: 'barbell-back-squat', exerciseName: 'Barbell Back Squat', muscleGroup: 'Legs', defaultSets: 4 },
      { exerciseId: 'leg-press', exerciseName: 'Leg Press', muscleGroup: 'Legs', defaultSets: 3 },
      { exerciseId: 'romanian-deadlift', exerciseName: 'Romanian Deadlift (RDL)', muscleGroup: 'Legs', defaultSets: 3 },
      { exerciseId: 'leg-extension', exerciseName: 'Leg Extension', muscleGroup: 'Legs', defaultSets: 3 },
      { exerciseId: 'seated-leg-curl', exerciseName: 'Seated Leg Curl', muscleGroup: 'Legs', defaultSets: 3 },
      { exerciseId: 'standing-calf-raise', exerciseName: 'Standing Calf Raise', muscleGroup: 'Legs', defaultSets: 4 },
    ],
  },
];
