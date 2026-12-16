/**
 * Built-in exercise library and pre-configured workout templates.
 */

export const EXERCISE_LIBRARY = [
  { name: "Barbell Bench Press", muscle: "Chest", defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
  { name: "Incline Dumbbell Press", muscle: "Upper Chest", defaultSets: 3, defaultReps: 10, defaultWeight: 22 },
  { name: "Overhead Shoulder Press", muscle: "Shoulders", defaultSets: 3, defaultReps: 8, defaultWeight: 40 },
  { name: "Lateral Raises", muscle: "Shoulders", defaultSets: 3, defaultReps: 14, defaultWeight: 10 },
  { name: "Tricep Rope Pushdown", muscle: "Triceps", defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
  { name: "Pull-Ups / Lat Pulldown", muscle: "Back", defaultSets: 4, defaultReps: 10, defaultWeight: 55 },
  { name: "Barbell Bent-Over Row", muscle: "Back", defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
  { name: "Seated Cable Row", muscle: "Mid Back", defaultSets: 3, defaultReps: 12, defaultWeight: 50 },
  { name: "Face Pulls", muscle: "Rear Delts", defaultSets: 3, defaultReps: 15, defaultWeight: 20 },
  { name: "Dumbbell Bicep Curls", muscle: "Biceps", defaultSets: 3, defaultReps: 12, defaultWeight: 14 },
  { name: "Barbell Back Squat", muscle: "Quads & Glutes", defaultSets: 4, defaultReps: 6, defaultWeight: 80 },
  { name: "Romanian Deadlift", muscle: "Hamstrings", defaultSets: 3, defaultReps: 10, defaultWeight: 70 },
  { name: "Leg Press", muscle: "Legs", defaultSets: 3, defaultReps: 12, defaultWeight: 120 },
  { name: "Walking Lunges", muscle: "Legs", defaultSets: 3, defaultReps: 12, defaultWeight: 16 },
  { name: "Standing Calf Raises", muscle: "Calves", defaultSets: 4, defaultReps: 15, defaultWeight: 40 },
  { name: "Conventional Deadlift", muscle: "Posterior Chain", defaultSets: 3, defaultReps: 5, defaultWeight: 100 },
  { name: "Hanging Leg Raises", muscle: "Core", defaultSets: 3, defaultReps: 12, defaultWeight: 0 },
  { name: "Plank Hold (sec)", muscle: "Core", defaultSets: 3, defaultReps: 45, defaultWeight: 0 },
  { name: "Kettlebell Swings", muscle: "Conditioning", defaultSets: 4, defaultReps: 15, defaultWeight: 20 },
  { name: "Rowing Machine Intervals", muscle: "Cardio", defaultSets: 4, defaultReps: 60, defaultWeight: 0 },
];

export const DEFAULT_TEMPLATES = [
  {
    id: "push-day",
    name: "Push Day",
    category: "Hypertrophy",
    duration: 50,
    description: "Chest, shoulders, and triceps focus with compound pressing and isolation finishers.",
    exercises: [
      "Barbell Bench Press",
      "Incline Dumbbell Press",
      "Overhead Shoulder Press",
      "Lateral Raises",
      "Tricep Rope Pushdown",
    ],
  },
  {
    id: "pull-day",
    name: "Pull Day",
    category: "Hypertrophy",
    duration: 50,
    description: "Build back width, thickness, rear delts, and biceps with controlled pulling movements.",
    exercises: [
      "Pull-Ups / Lat Pulldown",
      "Barbell Bent-Over Row",
      "Seated Cable Row",
      "Face Pulls",
      "Dumbbell Bicep Curls",
    ],
  },
  {
    id: "leg-day",
    name: "Leg Day",
    category: "Strength",
    duration: 55,
    description: "Lower-body strength and hypertrophy targeting quads, hamstrings, glutes, and calves.",
    exercises: [
      "Barbell Back Squat",
      "Romanian Deadlift",
      "Leg Press",
      "Walking Lunges",
      "Standing Calf Raises",
    ],
  },
  {
    id: "full-body",
    name: "Full Body Foundation",
    category: "Strength",
    duration: 45,
    description: "Balanced 3-day-a-week full body template hitting every major movement pattern.",
    exercises: [
      "Barbell Back Squat",
      "Barbell Bench Press",
      "Barbell Bent-Over Row",
      "Overhead Shoulder Press",
      "Plank Hold (sec)",
    ],
  },
  {
    id: "core-conditioning",
    name: "Core & Conditioning",
    category: "Conditioning",
    duration: 35,
    description: "High-energy metabolic conditioning paired with targeted abdominal stability work.",
    exercises: [
      "Kettlebell Swings",
      "Rowing Machine Intervals",
      "Hanging Leg Raises",
      "Plank Hold (sec)",
    ],
  },
];

/**
 * Looks up metadata for an exercise name, falling back to sensible defaults for custom exercises.
 */
export function findExerciseMeta(name) {
  return (
    EXERCISE_LIBRARY.find((exercise) => exercise.name === name) || {
      name,
      muscle: "Custom",
      defaultSets: 3,
      defaultReps: 10,
      defaultWeight: 20,
    }
  );
}

export function getExerciseDefaults(name, settings = {}) {
  const meta = findExerciseMeta(name);
  const weight = Number(settings.weight);
  const reps = Number(settings.reps);

  return {
    weight: Number.isFinite(weight) && weight >= 0 ? weight : meta.defaultWeight,
    reps: Number.isFinite(reps) && reps >= 0 ? reps : meta.defaultReps,
  };
}
