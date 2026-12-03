import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  clearAllData,
  createBackup,
  parseBackup,
  restoreBackup,
} from "../../src/db/backup";
import { createContentItem } from "../../src/domain/content/service";
import { createInboxNote } from "../../src/domain/inbox/service";
import { createGame } from "../../src/domain/games/service";
import { searchAll } from "../../src/domain/search/service";
import {
  listTrash,
  permanentlyDeleteTrashItem,
  restoreTrashItem,
} from "../../src/domain/trash/service";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe("backup and restore", () => {
  it("exports all tables and restores a complete snapshot", async () => {
    await createInboxNote("备份中的备忘");
    await createContentItem({ title: "备份中的内容", platform: "公众号" });
    await createGame({ title: "备份中的游戏" });
    const backup = await createBackup();

    expect(backup.format).toBe("hlee-personal-workbench-backup");
    expect(backup.schemaVersion).toBe(2);
    expect(backup.data.inbox).toHaveLength(1);
    expect(backup.data.contentItems).toHaveLength(1);
    expect(backup.data.games).toHaveLength(1);

    await clearAllData();
    expect(await db.inbox.count()).toBe(0);
    await restoreBackup(backup);

    expect(await db.inbox.count()).toBe(1);
    expect(await db.contentItems.count()).toBe(1);
    expect(await db.games.count()).toBe(1);
  });

  it("rejects invalid and future backups without changing current data", async () => {
    await createInboxNote("必须保留的数据");
    expect(() => parseBackup("{not json}")).toThrow("不是有效的 JSON");

    const backup = await createBackup();
    const future = {
      ...backup,
      schemaVersion: 99,
    };
    expect(() => parseBackup(JSON.stringify(future))).toThrow(
      "备份版本高于当前应用支持版本",
    );
    await expect(
      restoreBackup(future as unknown as typeof backup),
    ).rejects.toThrow("备份版本高于当前应用支持版本");
    expect(await db.inbox.count()).toBe(1);
  });

  it("accepts a version 1 backup by adding empty reading tables", async () => {
    const backup = (await createBackup()) as unknown as {
      schemaVersion: number;
      data: Record<string, unknown[]>;
    };
    backup.schemaVersion = 1;
    delete backup.data.readingBooks;
    delete backup.data.readingProgress;
    delete backup.data.readingNotes;

    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.data.readingBooks).toEqual([]);
    expect(parsed.data.readingProgress).toEqual([]);
    expect(parsed.data.readingNotes).toEqual([]);
  });
});

describe("trash and search", () => {
  it("restores and permanently deletes trash records", async () => {
    const note = await createInboxNote("可恢复记录");
    await db.inbox.put({
      ...note,
      deletedAt: new Date().toISOString(),
    });
    const trash = await listTrash();
    expect(trash[0]).toMatchObject({ title: "可恢复记录", module: "收件箱" });

    await restoreTrashItem(trash[0].tableName, trash[0].id);
    expect((await db.inbox.get(note.id))?.deletedAt).toBeNull();

    await db.inbox.put({
      ...(await db.inbox.get(note.id))!,
      deletedAt: new Date().toISOString(),
    });
    await permanentlyDeleteTrashItem("inbox", note.id);
    expect(await db.inbox.get(note.id)).toBeUndefined();
  });

  it("searches records across modules", async () => {
    await createContentItem({ title: "搜索目标内容", platform: "B站" });
    await createGame({ title: "搜索目标游戏" });
    const results = await searchAll("搜索目标");
    expect(new Set(results.map((result) => result.module))).toEqual(
      new Set(["自媒体", "游戏娱乐"]),
    );
  });
});
