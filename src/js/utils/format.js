/**
 * Formatting and sanitization utilities.
 */

export function formatMMSS(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function computeWorkoutMetrics(workout) {
  let totalSets = 0;
  let completedSets = 0;
  let totalVolume = 0;

  workout.exercises.forEach((exercise) => {
    exercise.sets.forEach((set) => {
      totalSets += 1;
      if (set.done) {
        completedSets += 1;
        totalVolume += (Number(set.weight) || 0) * (Number(set.reps) || 0);
      }
    });
  });

  return {
    totalSets,
    completedSets,
    totalVolume: Math.round(totalVolume),
  };
}
