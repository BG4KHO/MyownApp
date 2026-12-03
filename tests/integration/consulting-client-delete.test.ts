import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  createConsultingClient,
  createConsultingDeliverable,
  createConsultingEngagement,
  createConsultingFollowUp,
  createConsultingMeeting,
  createConsultingTimeEntry,
  deleteConsultingClient,
  deleteConsultingEngagement,
} from "../../src/domain/consulting/service";
import { baseRecord } from "../../src/domain/types";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe("consulting client deletion", () => {
  it("soft-deletes the client and all dependent consulting records", async () => {
    const target = await createConsultingClient({ name: "待删除客户" });
    const retained = await createConsultingClient({ name: "保留客户" });
    const engagement = await createConsultingEngagement(target.id, {
      name: "待删除项目",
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
      minutes: 30,
    });
    const today = {
      ...baseRecord(),
      title: "关联今日事项",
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

    const result = await deleteConsultingClient(target.id);
    expect(result.engagements).toBe(1);

    expect((await db.consultingClients.get(target.id))?.deletedAt).toBeTruthy();
    expect((await db.consultingEngagements.get(engagement.id))?.deletedAt).toBeTruthy();
    expect((await db.consultingMeetings.get(meeting.id))?.deletedAt).toBeTruthy();
    expect((await db.consultingDeliverables.get(deliverable.id))?.deletedAt).toBeTruthy();
    expect((await db.consultingFollowUps.get(followUp.id))?.deletedAt).toBeTruthy();
    expect((await db.consultingTimeEntries.get(time.id))?.deletedAt).toBeTruthy();
    expect((await db.todayItems.get(today.id))?.deletedAt).toBeTruthy();
    expect((await db.consultingClients.get(retained.id))?.deletedAt).toBeNull();
  });

  it("deletes a consulting project and its dependent records only", async () => {
    const client = await createConsultingClient({ name: "保留的客户" });
    const engagement = await createConsultingEngagement(client.id, {
      name: "待删除项目",
    });
    const meeting = await createConsultingMeeting(engagement.id, {
      title: "项目会议",
      meetingDate: "2026-12-03",
    });
    const deliverable = await createConsultingDeliverable(
      engagement.id,
      "项目交付物",
    );
    const followUp = await createConsultingFollowUp(engagement.id, {
      title: "项目跟进",
    });
    const time = await createConsultingTimeEntry(engagement.id, {
      date: "2026-12-03",
      minutes: 45,
    });

    await deleteConsultingEngagement(engagement.id);

    expect(
      (await db.consultingEngagements.get(engagement.id))?.deletedAt,
    ).toBeTruthy();
    expect((await db.consultingMeetings.get(meeting.id))?.deletedAt).toBeTruthy();
    expect(
      (await db.consultingDeliverables.get(deliverable.id))?.deletedAt,
    ).toBeTruthy();
    expect(
      (await db.consultingFollowUps.get(followUp.id))?.deletedAt,
    ).toBeTruthy();
    expect(
      (await db.consultingTimeEntries.get(time.id))?.deletedAt,
    ).toBeTruthy();
    expect((await db.consultingClients.get(client.id))?.deletedAt).toBeNull();
  });
});
