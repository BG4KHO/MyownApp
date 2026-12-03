import type { EntityTable } from "dexie";
import type { BaseRecord } from "../domain/types";
import { nowIso } from "../domain/types";
import { db, type WorkbenchDatabase } from "./database";

export type RecordTable<T extends BaseRecord> = EntityTable<T, "id">;

export interface Repository<T extends BaseRecord> {
  list(includeDeleted?: boolean): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  create(record: T): Promise<T>;
  update(id: string, changes: Partial<Omit<T, "id" | "createdAt">>): Promise<T>;
  archive(id: string): Promise<void>;
  unarchive(id: string): Promise<void>;
  softDelete(id: string): Promise<void>;
  restore(id: string): Promise<void>;
  permanentDelete(id: string): Promise<void>;
}

export function createRepository<T extends BaseRecord>(
  table: RecordTable<T>,
  database: WorkbenchDatabase = db,
): Repository<T> {
  void database;
  return {
    async list(includeDeleted = false) {
      const records = await table.toArray();
      return includeDeleted
        ? records
        : records.filter((record) => !record.deletedAt);
    },
    get(id) {
      return table.get(id as never) as Promise<T | undefined>;
    },
    async create(record) {
      await table.add(record);
      return record;
    },
    async update(id, changes) {
      const current = (await table.get(id as never)) as T | undefined;
      if (!current) throw new Error("记录不存在");
      const updated = {
        ...current,
        ...changes,
        id,
        updatedAt: nowIso(),
      } as T;
      await table.put(updated);
      return updated;
    },
    async archive(id) {
      await this.update(id, { archivedAt: nowIso() } as Partial<T>);
    },
    async unarchive(id) {
      await this.update(id, { archivedAt: null } as Partial<T>);
    },
    async softDelete(id) {
      await this.update(id, { deletedAt: nowIso() } as Partial<T>);
    },
    async restore(id) {
      await this.update(id, { deletedAt: null } as Partial<T>);
    },
    async permanentDelete(id) {
      await table.delete(id as never);
    },
  };
}

export const repositories = {
  inbox: createRepository(db.inbox),
  today: createRepository(db.todayItems),
  reviews: createRepository(db.dailyReviews),
  content: createRepository(db.contentItems),
  devProjects: createRepository(db.devProjects),
  devIssues: createRepository(db.devIssues),
  workSessions: createRepository(db.workSessions),
  clients: createRepository(db.consultingClients),
  engagements: createRepository(db.consultingEngagements),
  meetings: createRepository(db.consultingMeetings),
  deliverables: createRepository(db.consultingDeliverables),
  followUps: createRepository(db.consultingFollowUps),
  consultingTime: createRepository(db.consultingTimeEntries),
  fitnessPlans: createRepository(db.fitnessPlans),
  exercises: createRepository(db.exercises),
  fitnessSessions: createRepository(db.fitnessSessions),
  workoutSets: createRepository(db.workoutSets),
  bodyMetrics: createRepository(db.bodyMetrics),
  recipes: createRepository(db.recipes),
  meals: createRepository(db.mealEntries),
  groceries: createRepository(db.groceryItems),
  waterLogs: createRepository(db.waterLogs),
  games: createRepository(db.games),
  gameSessions: createRepository(db.gameSessions),
  readingBooks: createRepository(db.readingBooks),
  readingProgress: createRepository(db.readingProgress),
  readingNotes: createRepository(db.readingNotes),
  settings: createRepository(db.settings),
  appMeta: createRepository(db.appMeta),
};

export async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return false;
  return navigator.storage.persist();
}

export async function storageEstimate() {
  if (!navigator.storage?.estimate) {
    return { usage: 0, quota: 0 };
  }
  const estimate = await navigator.storage.estimate();
  return {
    usage: estimate.usage ?? 0,
    quota: estimate.quota ?? 0,
  };
}
