import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  type ContentItem,
  type ConsultingClient,
  type ConsultingEngagement,
  type DevIssue,
  type DevProject,
  type InboxNote,
  type SourceKind,
} from "../types";
import { createTodayItemDraft } from "../today/service";

export type InboxConversionTarget =
  | "today"
  | "content"
  | "development"
  | "consulting";

export async function createInboxNote(
  text: string,
  database: WorkbenchDatabase = db,
) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("备忘内容不能为空");
  const note: InboxNote = { ...baseRecord(), text: trimmed };
  await database.inbox.add(note);
  return note;
}

export async function listOpenInboxNotes(database: WorkbenchDatabase = db) {
  const notes = await database.inbox.orderBy("createdAt").reverse().toArray();
  return notes.filter((note) => !note.deletedAt && !note.convertedAt);
}

export async function convertInboxNote(
  noteId: string,
  target: InboxConversionTarget,
  date: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    [
      database.inbox,
      database.todayItems,
      database.contentItems,
      database.devProjects,
      database.devIssues,
      database.consultingClients,
      database.consultingEngagements,
      database.consultingFollowUps,
    ],
    async () => {
      const note = await database.inbox.get(noteId);
      if (!note || note.deletedAt) throw new Error("备忘不存在");
      if (note.convertedAt) throw new Error("该备忘已经处理");

      let convertedKind: SourceKind;
      let convertedRecordId: string;

      if (target === "today") {
        const item = createTodayItemDraft(date, { title: note.text });
        item.sourceKind = "inbox";
        item.sourceId = note.id;
        item.sourceLabel = note.text;
        await database.todayItems.add(item);
        convertedKind = "today";
        convertedRecordId = item.id;
      } else if (target === "content") {
        const at = new Date().toISOString();
        const content: ContentItem = {
          ...baseRecord(),
          title: note.text.slice(0, 80),
          platform: "公众号",
          format: "文章",
          stage: "idea",
          hook: note.text,
          outline: "",
          body: "",
          materials: "",
          plannedPublishDate: null,
          publishedAt: null,
          metrics: "",
          viewCount: 0,
          likeCount: 0,
          commentCount: 0,
          shareCount: 0,
          favoriteCount: 0,
          retrospective: "",
          createdAt: at,
          updatedAt: at,
        };
        await database.contentItems.add(content);
        convertedKind = "content";
        convertedRecordId = content.id;
      } else if (target === "development") {
        let project = (await database.devProjects.toArray()).find(
          (candidate) => !candidate.deletedAt && candidate.status === "active",
        );
        if (!project) {
          project = {
            ...baseRecord(),
            name: "个人项目",
            description: "",
            status: "active",
            localPath: "",
          } satisfies DevProject;
          await database.devProjects.add(project);
        }
        const issue: DevIssue = {
          ...baseRecord(),
          projectId: project.id,
          title: note.text,
          kind: "task",
          status: "backlog",
          priority: "medium",
          acceptance: "",
          notes: note.text,
          localPath: "",
          runningSince: null,
          accumulatedMs: 0,
          completedAt: null,
        };
        await database.devIssues.add(issue);
        convertedKind = "development";
        convertedRecordId = issue.id;
      } else {
        let client = (await database.consultingClients.toArray()).find(
          (candidate) => !candidate.deletedAt && candidate.status === "active",
        );
        if (!client) {
          client = {
            ...baseRecord(),
            name: "待归类客户",
            contact: "",
            status: "active",
            notes: "",
          } satisfies ConsultingClient;
          await database.consultingClients.add(client);
        }
        let engagement = (await database.consultingEngagements.toArray()).find(
          (candidate) =>
            candidate.clientId === client.id &&
            !candidate.deletedAt &&
            candidate.stage !== "completed",
        );
        if (!engagement) {
          engagement = {
            ...baseRecord(),
            clientId: client.id,
            name: "待归类咨询项目",
            stage: "active",
            startDate: date,
            endDate: null,
            nextAction: note.text,
            paymentStatus: "pending",
          } satisfies ConsultingEngagement;
          await database.consultingEngagements.add(engagement);
        }
        const followUp = {
          ...baseRecord(),
          engagementId: engagement.id,
          meetingId: null,
          title: note.text,
          dueDate: date,
          completedAt: null,
          todayItemId: null,
        };
        await database.consultingFollowUps.add(followUp);
        convertedKind = "consulting";
        convertedRecordId = followUp.id;
      }

      const at = new Date().toISOString();
      await database.inbox.put({
        ...note,
        convertedKind,
        convertedRecordId,
        convertedAt: at,
        updatedAt: at,
      });
      return { kind: convertedKind, id: convertedRecordId };
    },
  );
}
