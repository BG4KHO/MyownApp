import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  createContentItem,
  deleteContentItem,
} from "../../src/domain/content/service";
import {
  createConsultingClient,
  createConsultingDeliverable,
  createConsultingEngagement,
  createConsultingFollowUp,
  createConsultingMeeting,
  createConsultingTimeEntry,
  deleteConsultingDeliverable,
  deleteConsultingFollowUp,
  deleteConsultingMeeting,
  deleteConsultingTimeEntry,
} from "../../src/domain/consulting/service";
import {
  createDevIssue,
  createDevProject,
  deleteDevProject,
} from "../../src/domain/development/service";
import {
  createRecipe,
  deleteGroceryItem,
  deleteRecipe,
} from "../../src/domain/diet/service";
import {
  addWorkoutSet,
  createBodyMetric,
  createExercise,
  createFitnessPlan,
  createFitnessSession,
  deleteBodyMetric,
  deleteExercise,
  deleteFitnessPlan,
  deleteFitnessSession,
} from "../../src/domain/fitness/service";
import {
  addGameSession,
  createGame,
  deleteGame,
} from "../../src/domain/games/service";
import { baseRecord } from "../../src/domain/types";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe("record deletion", () => {
  it("soft-deletes content, development, diet, fitness and games", async () => {
    const content = await createContentItem({ title: "内容", platform: "B站" });
    await deleteContentItem(content.id);
    expect((await db.contentItems.get(content.id))?.deletedAt).toBeTruthy();

    const project = await createDevProject({ name: "项目" });
    const issue = await createDevIssue(project.id, { title: "事项" });
    await deleteDevProject(project.id);
    expect((await db.devProjects.get(project.id))?.deletedAt).toBeTruthy();
    expect((await db.devIssues.get(issue.id))?.deletedAt).toBeTruthy();

    const recipe = await createRecipe({ name: "食谱", ingredients: "番茄" });
    await deleteRecipe(recipe.id);
    const grocery = {
      ...baseRecord(),
      name: "番茄",
      quantity: "1",
      purchased: false,
      sourceWeek: "2026-12-01",
    };
    await db.groceryItems.add(grocery);
    await deleteGroceryItem(grocery.id);
    expect((await db.recipes.get(recipe.id))?.deletedAt).toBeTruthy();
    expect((await db.groceryItems.get(grocery.id))?.deletedAt).toBeTruthy();

    const plan = await createFitnessPlan({ name: "计划" });
    const exercise = await createExercise({ name: "深蹲" });
    const session = await createFitnessSession({
      date: "2026-12-03",
      title: "训练",
    });
    const set = await addWorkoutSet(session.id, exercise, {
      reps: 8,
      weight: 20,
      difficulty: 5,
    });
    const metric = await createBodyMetric({ date: "2026-12-03", weight: 70 });
    await deleteFitnessSession(session.id);
    await deleteFitnessPlan(plan.id);
    await deleteExercise(exercise.id);
    await deleteBodyMetric(metric.id);
    expect((await db.fitnessSessions.get(session.id))?.deletedAt).toBeTruthy();
    expect((await db.workoutSets.get(set.id))?.deletedAt).toBeTruthy();
    expect((await db.fitnessPlans.get(plan.id))?.deletedAt).toBeTruthy();
    expect((await db.exercises.get(exercise.id))?.deletedAt).toBeTruthy();
    expect((await db.bodyMetrics.get(metric.id))?.deletedAt).toBeTruthy();

    const game = await createGame({ title: "游戏" });
    const gameSession = await addGameSession(game.id, { minutes: 30 });
    await deleteGame(game.id);
    expect((await db.games.get(game.id))?.deletedAt).toBeTruthy();
    expect((await db.gameSessions.get(gameSession.id))?.deletedAt).toBeTruthy();
  });

  it("soft-deletes consulting records and linked today item", async () => {
    const client = await createConsultingClient({ name: "客户" });
    const engagement = await createConsultingEngagement(client.id, {
      name: "项目",
    });
    const meeting = await createConsultingMeeting(engagement.id, {
      title: "会议",
      meetingDate: "2026-12-03",
    });
    const deliverable = await createConsultingDeliverable(
      engagement.id,
      "交付物",
    );
    const followUp = await createConsultingFollowUp(engagement.id, {
      title: "跟进",
    });
    const time = await createConsultingTimeEntry(engagement.id, {
      date: "2026-12-03",
      minutes: 60,
    });
    const today = {
      ...baseRecord(),
      title: "跟进",
      date: "2026-12-03",
      priority: "normal" as const,
      sortOrder: 1,
      sourceKind: "consulting" as const,
      sourceId: followUp.id,
    };
    await db.todayItems.add(today);
    await db.consultingFollowUps.put({
      ...(await db.consultingFollowUps.get(followUp.id))!,
      todayItemId: today.id,
    });

    await deleteConsultingMeeting(meeting.id);
    await deleteConsultingDeliverable(deliverable.id);
    await deleteConsultingFollowUp(followUp.id);
    await deleteConsultingTimeEntry(time.id);

    expect((await db.consultingMeetings.get(meeting.id))?.deletedAt).toBeTruthy();
    expect(
      (await db.consultingDeliverables.get(deliverable.id))?.deletedAt,
    ).toBeTruthy();
    expect(
      (await db.consultingFollowUps.get(followUp.id))?.deletedAt,
    ).toBeTruthy();
    expect((await db.consultingTimeEntries.get(time.id))?.deletedAt).toBeTruthy();
    expect((await db.todayItems.get(today.id))?.deletedAt).toBeTruthy();
  });
});
