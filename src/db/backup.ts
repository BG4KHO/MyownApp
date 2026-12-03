import { z } from "zod";
import { allTableNames, db, type WorkbenchDatabase } from "./database";

export const BACKUP_FORMAT = "hlee-personal-workbench-backup";
export const SCHEMA_VERSION = 2;
export const APP_VERSION = "0.1.0";

const tableSchema = z.array(z.object({ id: z.string() }).passthrough());
const dataSchema = z.object(
  Object.fromEntries(allTableNames.map((name) => [name, tableSchema])),
).strict();
const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string().min(1),
  appVersion: z.string().min(1),
  data: dataSchema,
});

type TableName = (typeof allTableNames)[number];

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: Record<TableName, Array<Record<string, unknown> & { id: string }>>;
}

export function backupFileName(date = new Date()) {
  const stamp = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
    "-",
    String(date.getHours()).padStart(2, "0"),
    String(date.getMinutes()).padStart(2, "0"),
    String(date.getSeconds()).padStart(2, "0"),
  ].join("");
  return `hlee-personal-backup-${stamp}.json`;
}

export async function createBackup(
  database: WorkbenchDatabase = db,
): Promise<BackupEnvelope> {
  const exportedAt = new Date().toISOString();
  const meta = await database.appMeta.get("app-meta");
  if (meta) {
    await database.appMeta.put({
      ...meta,
      lastBackupAt: exportedAt,
      updatedAt: exportedAt,
    });
  }
  const data = {} as BackupEnvelope["data"];
  for (const tableName of allTableNames) {
    data[tableName] = (await database.table(tableName).toArray()) as Array<
      Record<string, unknown> & { id: string }
    >;
  }
  return {
    format: BACKUP_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    appVersion: APP_VERSION,
    data,
  };
}

export function parseBackup(raw: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("备份文件不是有效的 JSON");
  }
  if (parsed && typeof parsed === "object") {
    const candidate = parsed as { schemaVersion?: number; data?: Record<string, unknown[]> };
    if (candidate.schemaVersion === 1 && candidate.data) {
      candidate.data.readingBooks ??= [];
      candidate.data.readingProgress ??= [];
      candidate.data.readingNotes ??= [];
    }
  }
  const result = backupSchema.safeParse(parsed);
  if (!result.success) throw new Error("备份文件格式不合法");
  const backup = result.data as unknown as BackupEnvelope;
  if (backup.schemaVersion > SCHEMA_VERSION) {
    throw new Error("备份版本高于当前应用支持版本");
  }
  for (const tableName of allTableNames) {
    const ids = new Set<string>();
    for (const record of backup.data[tableName]) {
      const id = String(record.id);
      if (ids.has(id)) throw new Error(`备份中 ${tableName} 存在重复记录`);
      ids.add(id);
    }
  }
  return backup;
}

export function backupSummary(backup: BackupEnvelope) {
  return {
    exportedAt: backup.exportedAt,
    schemaVersion: backup.schemaVersion,
    totalRecords: Object.values(backup.data).reduce(
      (sum, records) => sum + records.length,
      0,
    ),
    counts: Object.fromEntries(
      allTableNames.map((name) => [name, backup.data[name].length]),
    ),
  };
}

export async function restoreBackup(
  backup: BackupEnvelope,
  database: WorkbenchDatabase = db,
) {
  const parsed = parseBackup(JSON.stringify(backup));
  const tables = allTableNames.map((name) => database.table(name));
  await database.transaction("rw", tables, async () => {
    for (const tableName of allTableNames) {
      const table = database.table(tableName);
      await table.clear();
      if (parsed.data[tableName].length) {
        await table.bulkAdd(parsed.data[tableName]);
      }
    }
    const meta = await database.appMeta.get("app-meta");
    if (meta) {
      await database.appMeta.put({
        ...meta,
        lastRestoreAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  });
}

export async function clearAllData(database: WorkbenchDatabase = db) {
  const businessTables = allTableNames.filter(
    (name) => name !== "settings" && name !== "appMeta",
  );
  const tables = businessTables.map((name) => database.table(name));
  await database.transaction("rw", tables, async () => {
    for (const table of tables) {
      await table.clear();
    }
  });
}
