import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  addFollowUpToToday,
  completeConsultingFollowUp,
  createConsultingClient,
  createConsultingEngagement,
  createConsultingFollowUp,
  createConsultingMeeting,
} from "../../src/domain/consulting/service";
import {
  addWorkoutSet,
  completeFitnessSession,
  createExercise,
  createFitnessPlan,
  createFitnessSession,
  getPreviousExercisePerformance,
} from "../../src/domain/fitness/service";

const day = "2026-12-03";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe("consulting workflow", () => {
  it("links a meeting follow-up to a today item and keeps completion in sync", async () => {
    const client = await createConsultingClient({ name: "测试客户" });
    const engagement = await createConsultingEngagement(client.id, {
      name: "年度咨询",
    });
    const meeting = await createConsultingMeeting(engagement.id, {
      title: "启动会议",
      meetingDate: day,
      decisions: "确认范围",
    });
    const followUp = await createConsultingFollowUp(engagement.id, {
      title: "发送会议纪要",
      meetingId: meeting.id,
      dueDate: day,
    });

    const todayItem = await addFollowUpToToday(followUp.id, day);
    expect(todayItem).toMatchObject({
      sourceKind: "consulting",
      sourceId: followUp.id,
    });
    expect(await db.consultingFollowUps.get(followUp.id)).toMatchObject({
      todayItemId: todayItem.id,
    });

    await completeConsultingFollowUp(followUp.id, true);
    expect((await db.todayItems.get(todayItem.id))?.completedAt).toBeTruthy();
  });
});

describe("fitness workflow", () => {
  it("records sets and exposes the latest prior performance", async () => {
    const plan = await createFitnessPlan({ name: "上下肢分化" });
    const exercise = await createExercise({ name: "深蹲" });
    const firstSession = await createFitnessSession({
      date: day,
      title: "下肢训练",
      planId: plan.id,
    });

    await addWorkoutSet(firstSession.id, exercise, {
      reps: 8,
      weight: 40,
      difficulty: 7,
    });
    await addWorkoutSet(firstSession.id, exercise, {
      reps: 8,
      weight: 42.5,
      difficulty: 8,
    });
    await completeFitnessSession(firstSession.id);

    const secondSession = await createFitnessSession({
      date: "2026-12-05",
      title: "再次下肢训练",
      planId: plan.id,
    });
    const previous = await getPreviousExercisePerformance(
      "深蹲",
      secondSession.id,
    );

    expect(previous).toHaveLength(2);
    expect(previous?.[1]).toMatchObject({ weight: 42.5, reps: 8 });
    expect((await db.fitnessSessions.get(firstSession.id))?.status).toBe(
      "completed",
    );
  });
});
