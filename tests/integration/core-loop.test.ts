import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  convertInboxNote,
  createInboxNote,
  listOpenInboxNotes,
} from "../../src/domain/inbox/service";
import {
  copyTodayItems,
  createTodayItem,
  listTodayItems,
  resolveCarryOver,
  saveDailyReview,
  setTodayFocus,
} from "../../src/domain/today/service";

const day = "2026-12-03";
const nextDay = "2026-12-04";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe("inbox and today core loop", () => {
  it("converts an inbox note into a linked today item", async () => {
    const note = await createInboxNote("完成首页摘要");
    const result = await convertInboxNote(note.id, "today", day);

    const item = await db.todayItems.get(result.id);
    expect(item).toMatchObject({
      title: "完成首页摘要",
      sourceKind: "inbox",
      sourceId: note.id,
    });
    expect((await db.inbox.get(note.id))?.convertedAt).toBeTruthy();
    expect(await listOpenInboxNotes()).toHaveLength(0);
  });

  it("limits today focus to three items", async () => {
    const items = await Promise.all(
      ["一", "二", "三", "四"].map((title) => createTodayItem(day, { title })),
    );

    await setTodayFocus(items[0].id, true);
    await setTodayFocus(items[1].id, true);
    await setTodayFocus(items[2].id, true);
    await expect(setTodayFocus(items[3].id, true)).rejects.toThrow(
      "今日重点最多只能选择三项",
    );
  });

  it("resolves unfinished items explicitly and copies a day", async () => {
    const item = await createTodayItem(day, { title: "昨天没有完成" });
    await resolveCarryOver(item.id, "move", nextDay);
    expect((await listTodayItems(nextDay))[0]).toMatchObject({
      title: "昨天没有完成",
      date: nextDay,
    });

    await copyTodayItems(nextDay, "2026-12-05");
    expect(await listTodayItems("2026-12-05")).toHaveLength(1);
  });

  it("saves a daily review that can be read again", async () => {
    await saveDailyReview(day, "完成主要内容", "继续测试");
    const review = await db.dailyReviews.where("date").equals(day).first();
    expect(review).toMatchObject({
      summary: "完成主要内容",
      tomorrowFirst: "继续测试",
    });
  });
});
