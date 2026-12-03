import type { DateKey } from "./types";

export interface CalendarCell {
  date: DateKey | null;
  day: number | null;
}

export const weekdayLabels = ["一", "二", "三", "四", "五", "六", "日"];

export function monthKeyFromDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(monthKey: string, delta: number) {
  const [year, month] = monthKey.split("-").map(Number);
  const shifted = new Date(year, month - 1 + delta, 1);
  return monthKeyFromDate(shifted);
}

export function buildMonthGrid(monthKey: string): CalendarCell[] {
  const [year, month] = monthKey.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const days = new Date(year, month, 0).getDate();
  const leading = (first.getDay() + 6) % 7;
  const cells: CalendarCell[] = Array.from({ length: leading }, () => ({
    date: null,
    day: null,
  }));
  for (let day = 1; day <= days; day += 1) {
    cells.push({
      date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      day,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ date: null, day: null });
  }
  return cells;
}

export function monthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return `${year} 年 ${month} 月`;
}
