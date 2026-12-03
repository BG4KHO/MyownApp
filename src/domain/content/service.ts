import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  nowIso,
  type ContentItem,
  type ContentStage,
} from "../types";

export const contentStages: Array<{ id: ContentStage; label: string }> = [
  { id: "idea", label: "灵感" },
  { id: "topic", label: "选题" },
  { id: "outline", label: "大纲" },
  { id: "draft", label: "创作" },
  { id: "ready", label: "待发布" },
  { id: "published", label: "已发布" },
];

export async function createContentItem(
  input: Pick<ContentItem, "title" | "platform"> &
    Partial<Pick<ContentItem, "format" | "stage" | "plannedPublishDate">>,
  database: WorkbenchDatabase = db,
) {
  const content: ContentItem = {
    ...baseRecord(),
    title: input.title.trim(),
    platform: input.platform,
    format: input.format ?? "文章",
    stage: input.stage ?? "idea",
    hook: "",
    outline: "",
    body: "",
    materials: "",
    plannedPublishDate: input.plannedPublishDate ?? null,
    publishedAt: null,
    metrics: "",
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    shareCount: 0,
    favoriteCount: 0,
    retrospective: "",
  };
  await database.contentItems.add(content);
  return content;
}

export async function updateContentItem(
  id: string,
  changes: Partial<ContentItem>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.contentItems.get(id);
  if (!current) throw new Error("自媒体内容不存在");
  const updated: ContentItem = {
    ...current,
    ...changes,
    id,
    updatedAt: nowIso(),
  };
  await database.contentItems.put(updated);
  return updated;
}

export async function changeContentStage(
  id: string,
  stage: ContentStage,
  database: WorkbenchDatabase = db,
) {
  return updateContentItem(
    id,
    {
      stage,
      publishedAt:
        stage === "published" ? nowIso() : stage === "ready" ? null : undefined,
    },
    database,
  );
}

export async function archiveContentItem(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return updateContentItem(id, { archivedAt: nowIso() }, database);
}

export async function deleteContentItem(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return updateContentItem(id, { deletedAt: nowIso() }, database);
}
