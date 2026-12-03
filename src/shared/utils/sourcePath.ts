import type { SourceKind } from "../../domain/types";

export function sourcePath(
  kind?: SourceKind | null,
  id?: string | null,
  fallback = "/",
) {
  if (!kind || !id) return fallback;
  if (kind === "content") return `/content?open=${encodeURIComponent(id)}`;
  if (kind === "development") return `/development?issue=${encodeURIComponent(id)}`;
  if (kind === "consulting") return `/consulting?followup=${encodeURIComponent(id)}`;
  if (kind === "fitness") return `/fitness?session=${encodeURIComponent(id)}`;
  if (kind === "games") return `/games?game=${encodeURIComponent(id)}`;
  if (kind === "today") return "/today";
  return fallback;
}
