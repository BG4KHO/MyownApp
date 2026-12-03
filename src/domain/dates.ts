import type { DateKey } from "./types";

export function dateKeyFromDate(date: Date): DateKey {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(value: DateKey): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(value: DateKey, days: number): DateKey {
  const date = parseDateKey(value);
  date.setDate(date.getDate() + days);
  return dateKeyFromDate(date);
}

export function previousDate(value: DateKey) {
  return addDays(value, -1);
}

export function formatDateLabel(value: DateKey) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(parseDateKey(value));
}
