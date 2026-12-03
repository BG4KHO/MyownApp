import { allTableNames, db, type WorkbenchDatabase } from "../../db/database";

export interface TrashItem {
  id: string;
  tableName: (typeof allTableNames)[number];
  module: string;
  title: string;
  deletedAt: string;
}

const labels: Record<string, string> = {
  inbox: "收件箱",
  todayItems: "今日计划",
  dailyReviews: "今日复盘",
  contentItems: "自媒体",
  devProjects: "开发项目",
  devIssues: "开发事项",
  workSessions: "开发工时",
  consultingClients: "咨询客户",
  consultingEngagements: "咨询项目",
  consultingMeetings: "咨询会议",
  consultingDeliverables: "咨询交付",
  consultingFollowUps: "咨询跟进",
  consultingTimeEntries: "咨询工时",
  fitnessPlans: "训练计划",
  exercises: "健身动作",
  fitnessSessions: "训练记录",
  workoutSets: "训练动作组",
  bodyMetrics: "身体数据",
  recipes: "食谱",
  mealEntries: "饮食记录",
  groceryItems: "采购项",
  waterLogs: "饮水记录",
  games: "游戏",
  gameSessions: "游玩记录",
  readingBooks: "阅读书籍",
  readingProgress: "阅读进度",
  readingNotes: "读书笔记",
};

function recordTitle(record: Record<string, unknown>) {
  return String(
    record.title ??
      record.name ??
      record.text ??
      record.exerciseName ??
      "未命名记录",
  );
}

export async function listTrash(database: WorkbenchDatabase = db) {
  const items: TrashItem[] = [];
  const tables = allTableNames.filter(
    (name) => name !== "settings" && name !== "appMeta",
  );
  for (const tableName of tables) {
    const records = (await database.table(tableName).toArray()) as Array<
      Record<string, unknown>
    >;
    for (const record of records) {
      if (record.deletedAt) {
        items.push({
          id: String(record.id),
          tableName,
          module: labels[tableName] ?? tableName,
          title: recordTitle(record),
          deletedAt: String(record.deletedAt),
        });
      }
    }
  }
  return items.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

export async function restoreTrashItem(
  tableName: TrashItem["tableName"],
  id: string,
  database: WorkbenchDatabase = db,
) {
  const record = await database.table(tableName).get(id);
  if (!record) throw new Error("记录不存在");
  await database.table(tableName).put({
    ...record,
    deletedAt: null,
    updatedAt: new Date().toISOString(),
  });
}

export async function permanentlyDeleteTrashItem(
  tableName: TrashItem["tableName"],
  id: string,
  database: WorkbenchDatabase = db,
) {
  const record = await database.table(tableName).get(id);
  if (!record?.deletedAt) throw new Error("只能永久删除回收站中的记录");
  await database.table(tableName).delete(id);
}
