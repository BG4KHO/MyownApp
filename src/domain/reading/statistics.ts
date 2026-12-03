import { dateKeyFromDate } from "../dates";
import type {
  ReadingBook,
  ReadingNote,
  ReadingProgressEntry,
  ReadingStatus,
} from "../types";

export interface ReadingStatistics {
  totalBooks: number;
  readingBooks: number;
  finishedBooks: number;
  pagesRead: number;
  noteCount: number;
  statusCounts: Record<ReadingStatus, number>;
  monthlyPages: Array<{ month: string; pages: number }>;
}

function shiftMonthKey(month: string, delta: number) {
  const [year, value] = month.split("-").map(Number);
  const date = new Date(year, value - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function buildReadingStatistics(
  books: ReadingBook[],
  progress: ReadingProgressEntry[],
  notes: ReadingNote[],
  today = dateKeyFromDate(new Date()),
): ReadingStatistics {
  const activeBooks = books.filter((book) => !book.deletedAt);
  const activeProgress = progress.filter((entry) => !entry.deletedAt);
  const activeNotes = notes.filter((note) => !note.deletedAt);
  const statusCounts: Record<ReadingStatus, number> = {
    want: 0,
    reading: 0,
    finished: 0,
    paused: 0,
  };
  for (const book of activeBooks) statusCounts[book.status] += 1;
  const currentMonth = today.slice(0, 7);
  const monthlyPages = Array.from({ length: 6 }, (_, index) => {
    const month = shiftMonthKey(currentMonth, index - 5);
    return {
      month,
      pages: activeProgress
        .filter((entry) => entry.date.startsWith(month))
        .reduce(
          (sum, entry) => sum + Math.max(0, entry.toPage - entry.fromPage),
          0,
        ),
    };
  });
  return {
    totalBooks: activeBooks.length,
    readingBooks: statusCounts.reading,
    finishedBooks: statusCounts.finished,
    pagesRead: activeProgress.reduce(
      (sum, entry) => sum + Math.max(0, entry.toPage - entry.fromPage),
      0,
    ),
    noteCount: activeNotes.length,
    statusCounts,
    monthlyPages,
  };
}
