import type { Exercise, WorkoutSet } from "../types";

export interface ExerciseSummary {
  exerciseId: string;
  exerciseName: string;
  bodyPart: string;
  setCount: number;
  repsLabel: string;
}

export function summarizeSessionExercises(
  sessionId: string,
  sets: WorkoutSet[],
  exercises: Exercise[],
): ExerciseSummary[] {
  const selected = sets.filter(
    (set) => set.sessionId === sessionId && !set.deletedAt,
  );
  const grouped = new Map<string, WorkoutSet[]>();
  for (const set of selected) {
    const group = grouped.get(set.exerciseId) ?? [];
    group.push(set);
    grouped.set(set.exerciseId, group);
  }
  return [...grouped.entries()].map(([exerciseId, exerciseSets]) => {
    const exercise = exercises.find((item) => item.id === exerciseId);
    const reps = exerciseSets.map((set) => set.reps);
    const min = Math.min(...reps);
    const max = Math.max(...reps);
    return {
      exerciseId,
      exerciseName:
        exercise?.name ?? exerciseSets[0]?.exerciseName ?? "未知动作",
      bodyPart: exercise?.bodyPart?.trim() || "未分类",
      setCount: exerciseSets.length,
      repsLabel: min === max ? `${min} 次` : `${min}–${max} 次`,
    };
  });
}
