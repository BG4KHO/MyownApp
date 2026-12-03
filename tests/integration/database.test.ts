import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WorkbenchDatabase, ensureDatabaseDefaults } from "../../src/db/database";
import { createRepository } from "../../src/db/repository";
import { baseRecord, type InboxNote } from "../../src/domain/types";

let database: WorkbenchDatabase;

const makeInboxNote = (text: string): InboxNote => ({
  ...baseRecord(),
  text,
});

beforeEach(async () => {
  database = new WorkbenchDatabase(`test-${crypto.randomUUID()}`);
  await database.open();
  await ensureDatabaseDefaults(database);
});

afterEach(async () => {
  await database.delete();
  database.close();
});

describe("local database", () => {
  it("persists, updates, archives, deletes and restores a record", async () => {
    const repository = createRepository(database.inbox, database);
    const created = await repository.create(makeInboxNote("第一条记录"));

    expect(await repository.get(created.id)).toMatchObject({
      text: "第一条记录",
    });

    const updated = await repository.update(created.id, { text: "已更新" });
    expect(updated.text).toBe("已更新");

    await repository.archive(created.id);
    expect((await repository.get(created.id))?.archivedAt).toBeTruthy();

    await repository.softDelete(created.id);
    expect(await repository.list()).toHaveLength(0);
    expect(await repository.list(true)).toHaveLength(1);

    await repository.restore(created.id);
    expect(await repository.list()).toHaveLength(1);

    await repository.permanentDelete(created.id);
    expect(await repository.get(created.id)).toBeUndefined();
  });

  it("keeps all domain tables available with default settings", async () => {
    await ensureDatabaseDefaults(database);
    expect(await database.settings.get("app-settings")).toMatchObject({
      weekStartsOn: 1,
      interfaceStyle: "liquid",
      platforms: ["公众号", "小红书", "B站", "抖音"],
    });
    expect(await database.appMeta.get("app-meta")).toBeDefined();
  });

  it("reads records after reopening the same database", async () => {
    const name = database.name;
    const repository = createRepository(database.inbox, database);
    const note = await repository.create(makeInboxNote("重启后仍存在"));

    database.close();
    database = new WorkbenchDatabase(name);
    await database.open();

    expect(await database.inbox.get(note.id)).toMatchObject({
      text: "重启后仍存在",
    });
  });
});
