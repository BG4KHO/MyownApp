import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  nowIso,
  type ReadingBook,
  type ReadingNote,
  type ReadingProgressEntry,
  type ReadingStatus,
} from "../types";

export const readingStatusLabels: Record<ReadingStatus, string> = {
  want: "想读",
  reading: "在读",
  finished: "已读完",
  paused: "暂停",
};

export function readingProgress(book: ReadingBook) {
  if (book.totalPages <= 0) return 0;
  return Math.min(100, Math.max(0, (book.currentPage / book.totalPages) * 100));
}

export async function createReadingBook(
  input: Pick<ReadingBook, "title"> &
    Partial<
      Pick<
        ReadingBook,
        "author" | "category" | "status" | "totalPages" | "currentPage"
      >
    >,
  database: WorkbenchDatabase = db,
) {
  const totalPages = Math.max(0, Math.floor(input.totalPages ?? 0));
  const currentPage = Math.min(
    totalPages || Number.MAX_SAFE_INTEGER,
    Math.max(0, Math.floor(input.currentPage ?? 0)),
  );
  const status = input.status ?? (currentPage > 0 ? "reading" : "want");
  const book: ReadingBook = {
    ...baseRecord(),
    title: input.title.trim(),
    author: input.author?.trim() ?? "",
    category: input.category?.trim() ?? "",
    status,
    totalPages,
    currentPage,
    startedAt: currentPage > 0 ? new Date().toISOString().slice(0, 10) : null,
    finishedAt:
      status === "finished" ? new Date().toISOString().slice(0, 10) : null,
    rating: null,
    review: "",
  };
  await database.readingBooks.add(book);
  return book;
}

export async function updateReadingBook(
  id: string,
  changes: Partial<ReadingBook>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.readingBooks.get(id);
  if (!current) throw new Error("书籍不存在");
  const totalPages = Math.max(0, changes.totalPages ?? current.totalPages);
  const currentPage = Math.min(
    totalPages || Number.MAX_SAFE_INTEGER,
    Math.max(0, changes.currentPage ?? current.currentPage),
  );
  const status =
    changes.status ??
    (totalPages > 0 && currentPage >= totalPages ? "finished" : current.status);
  const updated: ReadingBook = {
    ...current,
    ...changes,
    totalPages,
    currentPage,
    status,
    finishedAt:
      status === "finished"
        ? current.finishedAt ?? new Date().toISOString().slice(0, 10)
        : null,
    updatedAt: nowIso(),
  };
  await database.readingBooks.put(updated);
  return updated;
}

export async function recordReadingProgress(
  bookId: string,
  input: Pick<ReadingProgressEntry, "date" | "toPage"> &
    Partial<Pick<ReadingProgressEntry, "minutes" | "note">>,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.readingBooks,
    database.readingProgress,
    async () => {
      const book = await database.readingBooks.get(bookId);
      if (!book || book.deletedAt) throw new Error("书籍不存在");
      const toPage = Math.min(
        book.totalPages || Number.MAX_SAFE_INTEGER,
        Math.max(0, Math.floor(input.toPage)),
      );
      const entry: ReadingProgressEntry = {
        ...baseRecord(),
        bookId,
        date: input.date,
        fromPage: book.currentPage,
        toPage,
        minutes: Math.max(0, Math.floor(input.minutes ?? 0)),
        note: input.note?.trim() ?? "",
      };
      await database.readingProgress.add(entry);
      const finished = book.totalPages > 0 && toPage >= book.totalPages;
      await database.readingBooks.put({
        ...book,
        status: finished ? "finished" : "reading",
        currentPage: toPage,
        startedAt: book.startedAt ?? input.date,
        finishedAt: finished ? input.date : null,
        updatedAt: nowIso(),
      });
      return entry;
    },
  );
}

export async function addReadingNote(
  bookId: string,
  input: Pick<ReadingNote, "content"> &
    Partial<Pick<ReadingNote, "page" | "quote">>,
  database: WorkbenchDatabase = db,
) {
  const content = input.content.trim();
  if (!content) throw new Error("笔记内容不能为空");
  const note: ReadingNote = {
    ...baseRecord(),
    bookId,
    page: input.page ?? null,
    content,
    quote: input.quote ?? false,
  };
  await database.readingNotes.add(note);
  return note;
}

export async function updateReadingNote(
  id: string,
  changes: Partial<ReadingNote>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.readingNotes.get(id);
  if (!current) throw new Error("阅读笔记不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.readingNotes.put(updated);
  return updated;
}

export async function deleteReadingNote(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.readingNotes.get(id);
  if (!current) throw new Error("阅读笔记不存在");
  await database.readingNotes.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}

export async function deleteReadingBook(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.readingBooks,
    database.readingProgress,
    database.readingNotes,
    async () => {
      const book = await database.readingBooks.get(id);
      if (!book) throw new Error("书籍不存在");
      const at = nowIso();
      const progress = await database.readingProgress
        .where("bookId")
        .equals(id)
        .toArray();
      const notes = await database.readingNotes
        .where("bookId")
        .equals(id)
        .toArray();
      await database.readingBooks.put({
        ...book,
        deletedAt: at,
        updatedAt: at,
      });
      await database.readingProgress.bulkPut(
        progress.map((entry) => ({ ...entry, deletedAt: at, updatedAt: at })),
      );
      await database.readingNotes.bulkPut(
        notes.map((note) => ({ ...note, deletedAt: at, updatedAt: at })),
      );
    },
  );
}
