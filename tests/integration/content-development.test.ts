import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  archiveContentItem,
  changeContentStage,
  createContentItem,
  updateContentItem,
} from "../../src/domain/content/service";
import {
  createDevIssue,
  createDevProject,
  pauseIssueTimer,
  startIssueTimer,
} from "../../src/domain/development/service";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  vi.useRealTimers();
  await db.delete();
});

describe("content workflow", () => {
  it("moves content through stages and persists publication review", async () => {
    const content = await createContentItem({
      title: "一篇内容",
      platform: "小红书",
    });
    await changeContentStage(content.id, "draft");
    await updateContentItem(content.id, {
      metrics: "阅读 1000",
      retrospective: "标题有效",
    });
    await changeContentStage(content.id, "published");

    expect(await db.contentItems.get(content.id)).toMatchObject({
      stage: "published",
      metrics: "阅读 1000",
      retrospective: "标题有效",
    });
    expect((await db.contentItems.get(content.id))?.publishedAt).toBeTruthy();

    await archiveContentItem(content.id);
    expect((await db.contentItems.get(content.id))?.archivedAt).toBeTruthy();
  });
});

describe("development timer", () => {
  it("persists elapsed time and creates a work session after pause", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-03T01:00:00.000Z"));
    const project = await createDevProject({ name: "工作台" });
    const issue = await createDevIssue(project.id, { title: "实现计时" });

    await startIssueTimer(issue.id);
    vi.advanceTimersByTime(125_000);
    await pauseIssueTimer(issue.id);

    const savedIssue = await db.devIssues.get(issue.id);
    const sessions = await db.workSessions
      .where("issueId")
      .equals(issue.id)
      .toArray();
    expect(savedIssue).toMatchObject({
      accumulatedMs: 125_000,
      runningSince: null,
      status: "doing",
    });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ durationMs: 125_000 });
  });
});
