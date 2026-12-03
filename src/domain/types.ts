export type ID = string;
export type DateKey = string;

export interface BaseRecord {
  id: ID;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
  deletedAt?: string | null;
}

export interface InboxNote extends BaseRecord {
  text: string;
  convertedKind?: SourceKind | null;
  convertedRecordId?: ID | null;
  convertedAt?: string | null;
}

export type SourceKind =
  | "inbox"
  | "today"
  | "content"
  | "development"
  | "consulting"
  | "fitness"
  | "diet"
  | "games";

export interface TodayItem extends BaseRecord {
  title: string;
  date: DateKey;
  startTime?: string | null;
  endTime?: string | null;
  priority: "normal" | "important" | "focus";
  focusRank?: number | null;
  completedAt?: string | null;
  notes?: string;
  sourceKind?: SourceKind | null;
  sourceId?: ID | null;
  sourceLabel?: string | null;
  sortOrder: number;
}

export interface DailyReview extends BaseRecord {
  date: DateKey;
  summary: string;
  tomorrowFirst: string;
}

export type ContentStage =
  | "idea"
  | "topic"
  | "outline"
  | "draft"
  | "ready"
  | "published";

export interface ContentItem extends BaseRecord {
  title: string;
  platform: string;
  format: string;
  stage: ContentStage;
  hook: string;
  outline: string;
  body: string;
  materials: string;
  plannedPublishDate?: DateKey | null;
  publishedAt?: string | null;
  metrics: string;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  shareCount?: number;
  favoriteCount?: number;
  retrospective: string;
}

export interface DevProject extends BaseRecord {
  name: string;
  description: string;
  status: "active" | "paused" | "completed";
  localPath: string;
}

export type DevIssueKind = "requirement" | "task" | "bug" | "verification";
export type DevIssueStatus = "backlog" | "planned" | "doing" | "verify" | "done";

export interface DevIssue extends BaseRecord {
  projectId: ID;
  title: string;
  kind: DevIssueKind;
  status: DevIssueStatus;
  priority: "low" | "medium" | "high";
  acceptance: string;
  notes: string;
  localPath: string;
  runningSince?: string | null;
  accumulatedMs: number;
  completedAt?: string | null;
}

export interface WorkSession extends BaseRecord {
  issueId: ID;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  note: string;
}

export interface ConsultingClient extends BaseRecord {
  name: string;
  contact: string;
  status: "active" | "paused" | "archived";
  notes: string;
}

export interface ConsultingEngagement extends BaseRecord {
  clientId: ID;
  name: string;
  stage: "discovery" | "active" | "delivery" | "completed";
  startDate?: DateKey | null;
  endDate?: DateKey | null;
  nextAction: string;
  paymentStatus: "pending" | "partial" | "paid";
}

export interface ConsultingMeeting extends BaseRecord {
  engagementId: ID;
  title: string;
  meetingDate: DateKey;
  participants: string;
  notes: string;
  decisions: string;
}

export interface ConsultingDeliverable extends BaseRecord {
  engagementId: ID;
  title: string;
  status: "planned" | "in_progress" | "delivered";
  dueDate?: DateKey | null;
}

export interface ConsultingFollowUp extends BaseRecord {
  engagementId: ID;
  meetingId?: ID | null;
  title: string;
  dueDate?: DateKey | null;
  completedAt?: string | null;
  todayItemId?: ID | null;
}

export interface ConsultingTimeEntry extends BaseRecord {
  engagementId: ID;
  date: DateKey;
  minutes: number;
  note: string;
}

export interface FitnessPlan extends BaseRecord {
  name: string;
  notes: string;
  schedule: string;
}

export interface Exercise extends BaseRecord {
  name: string;
  type: "strength" | "cardio" | "stretch";
  bodyPart?: string;
  notes: string;
}

export interface FitnessSession extends BaseRecord {
  date: DateKey;
  planId?: ID | null;
  title: string;
  status: "planned" | "completed";
  cardio: string;
  stretch: string;
  recovery: string;
  painNotes: string;
  completedAt?: string | null;
}

export interface WorkoutSet extends BaseRecord {
  sessionId: ID;
  exerciseId: ID;
  exerciseName: string;
  order: number;
  reps: number;
  weight: number;
  difficulty: number;
}

export interface BodyMetric extends BaseRecord {
  date: DateKey;
  weight?: number | null;
  waist?: number | null;
  notes: string;
}

export interface Recipe extends BaseRecord {
  name: string;
  ingredients: string;
  notes: string;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface MealEntry extends BaseRecord {
  date: DateKey;
  mealType: MealType;
  title: string;
  recipeId?: ID | null;
  location: "home" | "out";
  consumedAt?: string | null;
}

export interface GroceryItem extends BaseRecord {
  name: string;
  quantity: string;
  purchased: boolean;
  sourceWeek: DateKey;
}

export interface WaterLog extends BaseRecord {
  date: DateKey;
  amountMl: number;
}

export interface Game extends BaseRecord {
  title: string;
  platform: string;
  status: "backlog" | "playing" | "completed" | "paused" | "wishlist";
  priority: number;
  progress: string;
  rating?: number | null;
  notes: string;
  nextToPlay: boolean;
  completedAt?: string | null;
}

export interface GameSession extends BaseRecord {
  gameId: ID;
  playedAt: string;
  minutes: number;
  notes: string;
}

export type ReadingStatus = "want" | "reading" | "finished" | "paused";
export type InterfaceStyle = "liquid" | "notion" | "brutalism";

export interface ReadingBook extends BaseRecord {
  title: string;
  author: string;
  category: string;
  status: ReadingStatus;
  totalPages: number;
  currentPage: number;
  startedAt?: DateKey | null;
  finishedAt?: DateKey | null;
  rating?: number | null;
  review: string;
}

export interface ReadingProgressEntry extends BaseRecord {
  bookId: ID;
  date: DateKey;
  fromPage: number;
  toPage: number;
  minutes: number;
  note: string;
}

export interface ReadingNote extends BaseRecord {
  bookId: ID;
  page?: number | null;
  content: string;
  quote: boolean;
}

export interface AppSettings extends BaseRecord {
  workspaceName?: string;
  interfaceStyle?: InterfaceStyle;
  weekStartsOn: 0 | 1;
  theme: "light" | "dark";
  density: "comfortable" | "compact";
  weightUnit: "kg" | "lb";
  preferences: string;
  allergies: string;
  platforms: string[];
}

export interface AppMeta extends BaseRecord {
  lastBackupAt?: string | null;
  lastRestoreAt?: string | null;
  storagePersisted?: boolean | null;
}

export type DomainRecord =
  | InboxNote
  | TodayItem
  | DailyReview
  | ContentItem
  | DevProject
  | DevIssue
  | WorkSession
  | ConsultingClient
  | ConsultingEngagement
  | ConsultingMeeting
  | ConsultingDeliverable
  | ConsultingFollowUp
  | ConsultingTimeEntry
  | FitnessPlan
  | Exercise
  | FitnessSession
  | WorkoutSet
  | BodyMetric
  | Recipe
  | MealEntry
  | GroceryItem
  | WaterLog
  | Game
  | GameSession
  | ReadingBook
  | ReadingProgressEntry
  | ReadingNote
  | AppSettings
  | AppMeta;

export const nowIso = () => new Date().toISOString();
export const todayKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const makeId = () => crypto.randomUUID();

export function baseRecord(): BaseRecord {
  const at = nowIso();
  return {
    id: makeId(),
    createdAt: at,
    updatedAt: at,
    archivedAt: null,
    deletedAt: null,
  };
}
