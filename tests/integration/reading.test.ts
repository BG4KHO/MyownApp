import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  addReadingNote,
  createReadingBook,
  deleteReadingBook,
  readingProgress,
  recordReadingProgress,
} from "../../src/domain/reading/service";
import { buildReadingStatistics } from "../../src/domain/reading/statistics";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe("reading module", () => {
  it("records progress, auto-completes a book and calculates statistics", async () => {
    const book = await createReadingBook({
      title: "测试书",
      author: "作者",
      totalPages: 200,
    });
    await recordReadingProgress(book.id, {
      date: "2026-11-20",
      toPage: 50,
      minutes: 30,
    });
    await recordReadingProgress(book.id, {
      date: "2026-12-03",
      toPage: 200,
      minutes: 90,
    });
    await addReadingNote(book.id, {
      page: 120,
      content: "一条重要笔记",
      quote: true,
    });

    const updated = await db.readingBooks.get(book.id);
    expect(updated).toMatchObject({
      status: "finished",
      currentPage: 200,
      finishedAt: "2026-12-03",
    });
    expect(readingProgress(updated!)).toBe(100);

    const stats = buildReadingStatistics(
      await db.readingBooks.toArray(),
      await db.readingProgress.toArray(),
      await db.readingNotes.toArray(),
      "2026-12-03",
    );
    expect(stats).toMatchObject({
      totalBooks: 1,
      readingBooks: 0,
      finishedBooks: 1,
      pagesRead: 200,
      noteCount: 1,
    });
    expect(stats.monthlyPages.map((item) => item.pages)).toEqual([
      0, 0, 0, 0, 50, 150,
    ]);
  });

  it("deletes a book together with its progress and notes", async () => {
    const book = await createReadingBook({ title: "待删除书", totalPages: 100 });
    const progress = await recordReadingProgress(book.id, {
      date: "2026-12-03",
      toPage: 10,
    });
    const note = await addReadingNote(book.id, { content: "待删除笔记" });

    await deleteReadingBook(book.id);
    expect((await db.readingBooks.get(book.id))?.deletedAt).toBeTruthy();
    expect((await db.readingProgress.get(progress.id))?.deletedAt).toBeTruthy();
    expect((await db.readingNotes.get(note.id))?.deletedAt).toBeTruthy();
  });
});
