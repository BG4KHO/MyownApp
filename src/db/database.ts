import Dexie, { type EntityTable } from "dexie";
import type {
  AppMeta,
  AppSettings,
  BodyMetric,
  ConsultingClient,
  ConsultingDeliverable,
  ConsultingEngagement,
  ConsultingFollowUp,
  ConsultingMeeting,
  ConsultingTimeEntry,
  ContentItem,
  DailyReview,
  DevIssue,
  DevProject,
  Exercise,
  FitnessPlan,
  FitnessSession,
  Game,
  GameSession,
  GroceryItem,
  InboxNote,
  MealEntry,
  ReadingBook,
  ReadingNote,
  ReadingProgressEntry,
  Recipe,
  TodayItem,
  WaterLog,
  WorkSession,
  WorkoutSet,
} from "../domain/types";

export class WorkbenchDatabase extends Dexie {
  inbox!: EntityTable<InboxNote, "id">;
  todayItems!: EntityTable<TodayItem, "id">;
  dailyReviews!: EntityTable<DailyReview, "id">;
  contentItems!: EntityTable<ContentItem, "id">;
  devProjects!: EntityTable<DevProject, "id">;
  devIssues!: EntityTable<DevIssue, "id">;
  workSessions!: EntityTable<WorkSession, "id">;
  consultingClients!: EntityTable<ConsultingClient, "id">;
  consultingEngagements!: EntityTable<ConsultingEngagement, "id">;
  consultingMeetings!: EntityTable<ConsultingMeeting, "id">;
  consultingDeliverables!: EntityTable<ConsultingDeliverable, "id">;
  consultingFollowUps!: EntityTable<ConsultingFollowUp, "id">;
  consultingTimeEntries!: EntityTable<ConsultingTimeEntry, "id">;
  fitnessPlans!: EntityTable<FitnessPlan, "id">;
  exercises!: EntityTable<Exercise, "id">;
  fitnessSessions!: EntityTable<FitnessSession, "id">;
  workoutSets!: EntityTable<WorkoutSet, "id">;
  bodyMetrics!: EntityTable<BodyMetric, "id">;
  recipes!: EntityTable<Recipe, "id">;
  mealEntries!: EntityTable<MealEntry, "id">;
  groceryItems!: EntityTable<GroceryItem, "id">;
  waterLogs!: EntityTable<WaterLog, "id">;
  games!: EntityTable<Game, "id">;
  gameSessions!: EntityTable<GameSession, "id">;
  readingBooks!: EntityTable<ReadingBook, "id">;
  readingProgress!: EntityTable<ReadingProgressEntry, "id">;
  readingNotes!: EntityTable<ReadingNote, "id">;
  settings!: EntityTable<AppSettings, "id">;
  appMeta!: EntityTable<AppMeta, "id">;

  constructor(name = "hlee-personal-workbench") {
    super(name);
    this.version(1).stores({
      inbox: "id, createdAt, deletedAt, convertedAt",
      todayItems: "id, date, priority, focusRank, completedAt, deletedAt, sortOrder",
      dailyReviews: "id, date, deletedAt",
      contentItems:
        "id, stage, platform, plannedPublishDate, publishedAt, deletedAt, updatedAt",
      devProjects: "id, status, deletedAt, updatedAt",
      devIssues:
        "id, projectId, status, kind, priority, completedAt, deletedAt, updatedAt",
      workSessions: "id, issueId, startedAt, deletedAt",
      consultingClients: "id, status, deletedAt, updatedAt",
      consultingEngagements:
        "id, clientId, stage, paymentStatus, deletedAt, updatedAt",
      consultingMeetings: "id, engagementId, meetingDate, deletedAt",
      consultingDeliverables: "id, engagementId, status, dueDate, deletedAt",
      consultingFollowUps:
        "id, engagementId, meetingId, dueDate, completedAt, todayItemId, deletedAt",
      consultingTimeEntries: "id, engagementId, date, deletedAt",
      fitnessPlans: "id, deletedAt, updatedAt",
      exercises: "id, name, type, deletedAt",
      fitnessSessions: "id, date, planId, status, deletedAt",
      workoutSets: "id, sessionId, exerciseId, exerciseName, order, deletedAt",
      bodyMetrics: "id, date, deletedAt",
      recipes: "id, name, deletedAt",
      mealEntries: "id, date, mealType, recipeId, deletedAt",
      groceryItems: "id, sourceWeek, purchased, deletedAt",
      waterLogs: "id, date, deletedAt",
      games: "id, status, platform, nextToPlay, deletedAt, updatedAt",
      gameSessions: "id, gameId, playedAt, deletedAt",
      settings: "id, updatedAt",
      appMeta: "id, updatedAt",
    });
    this.version(2).stores({
      readingBooks: "id, status, updatedAt, deletedAt",
      readingProgress: "id, bookId, date, deletedAt",
      readingNotes: "id, bookId, createdAt, deletedAt",
    });
  }
}

export const db = new WorkbenchDatabase();

export const defaultSettings = (): AppSettings => {
  const at = new Date().toISOString();
  return {
    id: "app-settings",
    createdAt: at,
    updatedAt: at,
    archivedAt: null,
    deletedAt: null,
    workspaceName: "生活工作台",
    interfaceStyle: "liquid",
    weekStartsOn: 1,
    theme: "light",
    density: "comfortable",
    weightUnit: "kg",
    preferences: "",
    allergies: "",
    platforms: ["公众号", "小红书", "B站", "抖音"],
  };
};

export const defaultMeta = (): AppMeta => {
  const at = new Date().toISOString();
  return {
    id: "app-meta",
    createdAt: at,
    updatedAt: at,
    archivedAt: null,
    deletedAt: null,
    lastBackupAt: null,
    lastRestoreAt: null,
    storagePersisted: null,
  };
};

export async function ensureDatabaseDefaults(database = db) {
  await database.transaction("rw", database.settings, database.appMeta, async () => {
    if (!(await database.settings.get("app-settings"))) {
      await database.settings.put(defaultSettings());
    }
    if (!(await database.appMeta.get("app-meta"))) {
      await database.appMeta.put(defaultMeta());
    }
  });
}

export const allTableNames = [
  "inbox",
  "todayItems",
  "dailyReviews",
  "contentItems",
  "devProjects",
  "devIssues",
  "workSessions",
  "consultingClients",
  "consultingEngagements",
  "consultingMeetings",
  "consultingDeliverables",
  "consultingFollowUps",
  "consultingTimeEntries",
  "fitnessPlans",
  "exercises",
  "fitnessSessions",
  "workoutSets",
  "bodyMetrics",
  "recipes",
  "mealEntries",
  "groceryItems",
  "waterLogs",
  "games",
  "gameSessions",
  "readingBooks",
  "readingProgress",
  "readingNotes",
  "settings",
  "appMeta",
] as const;
