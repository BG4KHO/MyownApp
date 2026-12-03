import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  nowIso,
  type DevIssue,
  type DevIssueKind,
  type DevIssueStatus,
  type DevProject,
  type WorkSession,
} from "../types";

export const devStatuses: Array<{ id: DevIssueStatus; label: string }> = [
  { id: "backlog", label: "收集" },
  { id: "planned", label: "排期" },
  { id: "doing", label: "进行中" },
  { id: "verify", label: "待验证" },
  { id: "done", label: "已完成" },
];

export const issuePriorityLabels: Record<DevIssue["priority"], string> = {
  low: "低",
  medium: "中",
  high: "高",
};

export function issuePriorityLabel(priority: DevIssue["priority"]) {
  return issuePriorityLabels[priority];
}

export async function createDevProject(
  input: Pick<DevProject, "name"> &
    Partial<Pick<DevProject, "description" | "localPath">>,
  database: WorkbenchDatabase = db,
) {
  const project: DevProject = {
    ...baseRecord(),
    name: input.name.trim(),
    description: input.description ?? "",
    status: "active",
    localPath: input.localPath ?? "",
  };
  await database.devProjects.add(project);
  return project;
}

export async function createDevIssue(
  projectId: string,
  input: Pick<DevIssue, "title"> &
    Partial<
      Pick<DevIssue, "kind" | "status" | "priority" | "acceptance" | "notes">
    >,
  database: WorkbenchDatabase = db,
) {
  const issue: DevIssue = {
    ...baseRecord(),
    projectId,
    title: input.title.trim(),
    kind: input.kind ?? "task",
    status: input.status ?? "backlog",
    priority: input.priority ?? "medium",
    acceptance: input.acceptance ?? "",
    notes: input.notes ?? "",
    localPath: "",
    runningSince: null,
    accumulatedMs: 0,
    completedAt: null,
  };
  await database.devIssues.add(issue);
  return issue;
}

export async function updateDevIssue(
  id: string,
  changes: Partial<DevIssue>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.devIssues.get(id);
  if (!current) throw new Error("开发事项不存在");
  const updated: DevIssue = {
    ...current,
    ...changes,
    id,
    updatedAt: nowIso(),
  };
  await database.devIssues.put(updated);
  return updated;
}

export async function changeDevIssueStatus(
  id: string,
  status: DevIssueStatus,
  database: WorkbenchDatabase = db,
) {
  if (status === "done") {
    return updateDevIssue(
      id,
      { status, completedAt: nowIso(), runningSince: null },
      database,
    );
  }
  return updateDevIssue(id, { status, completedAt: null }, database);
}

export async function startIssueTimer(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.devIssues.get(id);
  if (!current) throw new Error("开发事项不存在");
  if (current.runningSince) return current;
  return updateDevIssue(
    id,
    { runningSince: nowIso(), status: "doing" },
    database,
  );
}

export async function pauseIssueTimer(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction("rw", database.devIssues, database.workSessions, async () => {
    const current = await database.devIssues.get(id);
    if (!current) throw new Error("开发事项不存在");
    if (!current.runningSince) return current;
    const endedAt = nowIso();
    const durationMs = Math.max(
      0,
      new Date(endedAt).getTime() - new Date(current.runningSince).getTime(),
    );
    const session: WorkSession = {
      ...baseRecord(),
      issueId: id,
      startedAt: current.runningSince,
      endedAt,
      durationMs,
      note: "",
    };
    await database.workSessions.add(session);
    return updateDevIssue(
      id,
      {
        runningSince: null,
        accumulatedMs: current.accumulatedMs + durationMs,
      },
      database,
    );
  });
}

export async function archiveDevProject(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction("rw", database.devProjects, database.devIssues, async () => {
    const current = await database.devProjects.get(id);
    if (!current) throw new Error("开发项目不存在");
    const at = nowIso();
    await database.devProjects.put({
      ...current,
      archivedAt: at,
      updatedAt: at,
    });
    const issues = await database.devIssues.where("projectId").equals(id).toArray();
    await database.devIssues.bulkPut(
      issues.map((issue) => ({ ...issue, archivedAt: at, updatedAt: at })),
    );
  });
}

export async function deleteDevIssue(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return updateDevIssue(id, { deletedAt: nowIso() }, database);
}

export async function deleteDevProject(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.devProjects,
    database.devIssues,
    database.workSessions,
    async () => {
      const current = await database.devProjects.get(id);
      if (!current) throw new Error("开发项目不存在");
      const at = nowIso();
      const issues = await database.devIssues
        .where("projectId")
        .equals(id)
        .toArray();
      const issueIds = new Set(issues.map((issue) => issue.id));
      const sessions = (await database.workSessions.toArray()).filter((session) =>
        issueIds.has(session.issueId),
      );
      await database.devProjects.put({
        ...current,
        deletedAt: at,
        updatedAt: at,
      });
      await database.devIssues.bulkPut(
        issues.map((issue) => ({ ...issue, deletedAt: at, updatedAt: at })),
      );
      await database.workSessions.bulkPut(
        sessions.map((session) => ({
          ...session,
          deletedAt: at,
          updatedAt: at,
        })),
      );
    },
  );
}

export function issueTimerMs(issue: DevIssue, now = Date.now()) {
  return (
    issue.accumulatedMs +
    (issue.runningSince
      ? Math.max(0, now - new Date(issue.runningSince).getTime())
      : 0)
  );
}

export function issueKindLabel(kind: DevIssueKind) {
  return {
    requirement: "需求",
    task: "任务",
    bug: "Bug",
    verification: "验证",
  }[kind];
}
