import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  makeId,
  nowIso,
  type DailyReview,
  type DateKey,
  type TodayItem,
} from "../types";

export type TimePeriod = "morning" | "afternoon" | "evening";

const periodDefaults: Record<TimePeriod, { startTime: string; endTime: string }> = {
  morning: { startTime: "09:00", endTime: "10:00" },
  afternoon: { startTime: "14:00", endTime: "15:00" },
  evening: { startTime: "19:00", endTime: "20:00" },
};

export function periodForTime(startTime?: string | null): TimePeriod {
  if (!startTime) return "morning";
  const hour = Number(startTime.slice(0, 2));
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}

export function createTodayItemDraft(
  date: DateKey,
  input: Partial<Pick<TodayItem, "title" | "startTime" | "endTime" | "notes">> = {},
): TodayItem {
  return {
    ...baseRecord(),
    title: input.title?.trim() || "未命名安排",
    date,
    startTime: input.startTime ?? null,
    endTime: input.endTime ?? null,
    priority: "normal",
    focusRank: null,
    completedAt: null,
    notes: input.notes ?? "",
    sourceKind: null,
    sourceId: null,
    sourceLabel: null,
    sortOrder: Date.now(),
  };
}

export async function listTodayItems(
  date: DateKey,
  database: WorkbenchDatabase = db,
) {
  const items = await database.todayItems.where("date").equals(date).toArray();
  return items
    .filter((item) => !item.deletedAt)
    .sort((a, b) => {
      if (a.completedAt && !b.completedAt) return 1;
      if (!a.completedAt && b.completedAt) return -1;
      return a.sortOrder - b.sortOrder;
    });
}

export async function createTodayItem(
  date: DateKey,
  input: Partial<Pick<TodayItem, "title" | "startTime" | "endTime" | "notes">> = {},
  database: WorkbenchDatabase = db,
) {
  const item = createTodayItemDraft(date, input);
  await database.todayItems.add(item);
  return item;
}

export async function updateTodayItem(
  id: string,
  changes: Partial<TodayItem>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.todayItems.get(id);
  if (!current) throw new Error("今日事项不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.todayItems.put(updated);
  return updated;
}

export async function toggleTodayItem(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.todayItems.get(id);
  if (!current) throw new Error("今日事项不存在");
  return updateTodayItem(
    id,
    { completedAt: current.completedAt ? null : nowIso() },
    database,
  );
}

export const completeTodayItem = toggleTodayItem;

export async function setTodayFocus(
  id: string,
  focused: boolean,
  database: WorkbenchDatabase = db,
) {
  return database.transaction("rw", database.todayItems, async () => {
    const current = await database.todayItems.get(id);
    if (!current) throw new Error("今日事项不存在");
    if (!focused) {
      return updateTodayItem(
        id,
        { priority: "normal", focusRank: null },
        database,
      );
    }
    if (current.priority === "focus") return current;
    const focusedItems = (await database.todayItems.toArray()).filter(
      (item) =>
        item.date === current.date &&
        item.priority === "focus" &&
        !item.deletedAt &&
        !item.completedAt,
    );
    if (focusedItems.length >= 3) {
      throw new Error("今日重点最多只能选择三项");
    }
    const usedRanks = new Set(focusedItems.map((item) => item.focusRank));
    const rank = [1, 2, 3].find((candidate) => !usedRanks.has(candidate)) ?? 1;
    return updateTodayItem(
      id,
      { priority: "focus", focusRank: rank },
      database,
    );
  });
}

export async function moveTodayItemToPeriod(
  id: string,
  period: TimePeriod,
  database: WorkbenchDatabase = db,
) {
  const defaults = periodDefaults[period];
  return updateTodayItem(
    id,
    {
      startTime: defaults.startTime,
      endTime: defaults.endTime,
      sortOrder: Date.now(),
    },
    database,
  );
}

export async function saveDailyReview(
  date: DateKey,
  summary: string,
  tomorrowFirst: string,
  database: WorkbenchDatabase = db,
) {
  const existing = (await database.dailyReviews.toArray()).find(
    (review) => review.date === date && !review.deletedAt,
  );
  if (existing) {
    const updated: DailyReview = {
      ...existing,
      summary,
      tomorrowFirst,
      updatedAt: nowIso(),
    };
    await database.dailyReviews.put(updated);
    return updated;
  }
  const review: DailyReview = {
    ...baseRecord(),
    date,
    summary,
    tomorrowFirst,
  };
  await database.dailyReviews.add(review);
  return review;
}

export async function resolveCarryOver(
  id: string,
  resolution: "complete" | "move" | "abandon",
  targetDate: DateKey,
  database: WorkbenchDatabase = db,
) {
  if (resolution === "complete") {
    return updateTodayItem(id, { completedAt: nowIso() }, database);
  }
  if (resolution === "move") {
    return updateTodayItem(
      id,
      { date: targetDate, completedAt: null, sortOrder: Date.now() },
      database,
    );
  }
  return updateTodayItem(id, { deletedAt: nowIso() }, database);
}

export async function copyTodayItems(
  sourceDate: DateKey,
  targetDate: DateKey,
  database: WorkbenchDatabase = db,
) {
  const source = await listTodayItems(sourceDate, database);
  const copies = source.map((item) => ({
    ...item,
    id: makeId(),
    date: targetDate,
    completedAt: null,
    priority: "normal" as const,
    focusRank: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    sortOrder: Date.now() + source.indexOf(item),
  }));
  await database.todayItems.bulkAdd(copies);
  return copies;
}
