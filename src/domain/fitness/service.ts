import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  nowIso,
  type BodyMetric,
  type Exercise,
  type FitnessPlan,
  type FitnessSession,
  type WorkoutSet,
} from "../types";

export async function createFitnessPlan(
  input: Pick<FitnessPlan, "name"> &
    Partial<Pick<FitnessPlan, "schedule" | "notes">>,
  database: WorkbenchDatabase = db,
) {
  const plan: FitnessPlan = {
    ...baseRecord(),
    name: input.name.trim(),
    schedule: input.schedule ?? "",
    notes: input.notes ?? "",
  };
  await database.fitnessPlans.add(plan);
  return plan;
}

export async function createExercise(
  input: Pick<Exercise, "name"> &
    Partial<Pick<Exercise, "type" | "bodyPart" | "notes">>,
  database: WorkbenchDatabase = db,
) {
  const exercise: Exercise = {
    ...baseRecord(),
    name: input.name.trim(),
    type: input.type ?? "strength",
    bodyPart: input.bodyPart?.trim() ?? "",
    notes: input.notes ?? "",
  };
  await database.exercises.add(exercise);
  return exercise;
}

export async function createFitnessSession(
  input: Pick<FitnessSession, "date" | "title"> &
    Partial<Pick<FitnessSession, "planId">>,
  database: WorkbenchDatabase = db,
) {
  const session: FitnessSession = {
    ...baseRecord(),
    date: input.date,
    planId: input.planId ?? null,
    title: input.title.trim(),
    status: "planned",
    cardio: "",
    stretch: "",
    recovery: "",
    painNotes: "",
    completedAt: null,
  };
  await database.fitnessSessions.add(session);
  return session;
}

export async function addWorkoutSet(
  sessionId: string,
  exercise: Pick<Exercise, "id" | "name">,
  input: Pick<WorkoutSet, "reps" | "weight" | "difficulty">,
  database: WorkbenchDatabase = db,
) {
  const existing = await database.workoutSets
    .where("sessionId")
    .equals(sessionId)
    .toArray();
  const workoutSet: WorkoutSet = {
    ...baseRecord(),
    sessionId,
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    order: existing.filter((item) => !item.deletedAt).length + 1,
    reps: input.reps,
    weight: input.weight,
    difficulty: input.difficulty,
  };
  await database.workoutSets.add(workoutSet);
  return workoutSet;
}

export async function completeFitnessSession(
  id: string,
  details: Partial<Pick<FitnessSession, "cardio" | "stretch" | "recovery" | "painNotes">> = {},
  database: WorkbenchDatabase = db,
) {
  const current = await database.fitnessSessions.get(id);
  if (!current) throw new Error("训练记录不存在");
  const updated: FitnessSession = {
    ...current,
    ...details,
    status: "completed",
    completedAt: nowIso(),
    updatedAt: nowIso(),
  };
  await database.fitnessSessions.put(updated);
  return updated;
}

export async function updateFitnessSession(
  id: string,
  changes: Partial<FitnessSession>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.fitnessSessions.get(id);
  if (!current) throw new Error("训练记录不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.fitnessSessions.put(updated);
  return updated;
}

export async function getPreviousExercisePerformance(
  exerciseName: string,
  excludeSessionId?: string,
  database: WorkbenchDatabase = db,
) {
  const sets = await database.workoutSets
    .where("exerciseName")
    .equals(exerciseName)
    .toArray();
  const eligible = sets
    .filter(
      (set) =>
        !set.deletedAt &&
        set.sessionId !== excludeSessionId &&
        set.exerciseName === exerciseName,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!eligible.length) return null;
  const latestSessionId = eligible[0].sessionId;
  return eligible
    .filter((set) => set.sessionId === latestSessionId)
    .sort((a, b) => a.order - b.order);
}

export async function createBodyMetric(
  input: Pick<BodyMetric, "date"> &
    Partial<Pick<BodyMetric, "weight" | "waist" | "notes">>,
  database: WorkbenchDatabase = db,
) {
  const metric: BodyMetric = {
    ...baseRecord(),
    date: input.date,
    weight: input.weight ?? null,
    waist: input.waist ?? null,
    notes: input.notes ?? "",
  };
  await database.bodyMetrics.add(metric);
  return metric;
}

export async function deleteFitnessPlan(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.fitnessPlans.get(id);
  if (!current) throw new Error("训练计划不存在");
  await database.fitnessPlans.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}

export async function deleteExercise(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.exercises.get(id);
  if (!current) throw new Error("训练动作不存在");
  await database.exercises.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}

export async function deleteFitnessSession(
  id: string,
  database: WorkbenchDatabase = db,
) {
  await database.transaction(
    "rw",
    database.fitnessSessions,
    database.workoutSets,
    async () => {
      const current = await database.fitnessSessions.get(id);
      if (!current) throw new Error("训练记录不存在");
      const at = nowIso();
      const sets = await database.workoutSets
        .where("sessionId")
        .equals(id)
        .toArray();
      await database.fitnessSessions.put({
        ...current,
        deletedAt: at,
        updatedAt: at,
      });
      await database.workoutSets.bulkPut(
        sets.map((set) => ({ ...set, deletedAt: at, updatedAt: at })),
      );
    },
  );
}

export async function deleteBodyMetric(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.bodyMetrics.get(id);
  if (!current) throw new Error("身体数据不存在");
  await database.bodyMetrics.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}
