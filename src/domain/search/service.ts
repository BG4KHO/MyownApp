import { db } from "../../db/database";

export interface SearchResult {
  id: string;
  module: string;
  title: string;
  subtitle: string;
  path: string;
  archived: boolean;
}

export async function searchAll(
  keyword: string,
  includeArchived = false,
): Promise<SearchResult[]> {
  const term = keyword.trim().toLocaleLowerCase();
  if (!term) return [];
  const results: SearchResult[] = [];
  const matches = (...values: Array<string | undefined | null>) =>
    values.filter(Boolean).join(" ").toLocaleLowerCase().includes(term);
  const visible = <T extends { archivedAt?: string | null; deletedAt?: string | null }>(
    record: T,
  ) => !record.deletedAt && (includeArchived || !record.archivedAt);

  const notes = await db.inbox.toArray();
  for (const note of notes) {
    if (visible(note) && matches(note.text)) {
      results.push({
        id: note.id,
        module: "收件箱",
        title: note.text,
        subtitle: note.convertedAt ? "已转换" : "待处理",
        path: "/",
        archived: false,
      });
    }
  }

  const today = await db.todayItems.toArray();
  for (const item of today) {
    if (visible(item) && matches(item.title, item.notes)) {
      results.push({
        id: item.id,
        module: "今日计划",
        title: item.title,
        subtitle: item.date,
        path: "/today",
        archived: Boolean(item.archivedAt),
      });
    }
  }

  const contents = await db.contentItems.toArray();
  for (const item of contents) {
    if (visible(item) && matches(item.title, item.hook, item.platform)) {
      results.push({
        id: item.id,
        module: "自媒体",
        title: item.title,
        subtitle: `${item.platform} · ${item.stage}`,
        path: `/content?open=${encodeURIComponent(item.id)}`,
        archived: Boolean(item.archivedAt),
      });
    }
  }

  const projects = await db.devProjects.toArray();
  for (const project of projects) {
    if (visible(project) && matches(project.name, project.description)) {
      results.push({
        id: project.id,
        module: "开发工作",
        title: project.name,
        subtitle: "开发项目",
        path: `/development?project=${encodeURIComponent(project.id)}`,
        archived: Boolean(project.archivedAt),
      });
    }
  }
  const issues = await db.devIssues.toArray();
  for (const issue of issues) {
    if (visible(issue) && matches(issue.title, issue.notes, issue.acceptance)) {
      results.push({
        id: issue.id,
        module: "开发工作",
        title: issue.title,
        subtitle: `${issue.kind} · ${issue.status}`,
        path: `/development?issue=${encodeURIComponent(issue.id)}`,
        archived: Boolean(issue.archivedAt),
      });
    }
  }

  const clients = await db.consultingClients.toArray();
  for (const client of clients) {
    if (visible(client) && matches(client.name, client.contact, client.notes)) {
      results.push({
        id: client.id,
        module: "咨询工作",
        title: client.name,
        subtitle: "客户",
        path: `/consulting?client=${encodeURIComponent(client.id)}`,
        archived: Boolean(client.archivedAt),
      });
    }
  }
  const engagements = await db.consultingEngagements.toArray();
  for (const engagement of engagements) {
    if (visible(engagement) && matches(engagement.name, engagement.nextAction)) {
      results.push({
        id: engagement.id,
        module: "咨询工作",
        title: engagement.name,
        subtitle: engagement.stage,
        path: `/consulting?engagement=${encodeURIComponent(engagement.id)}`,
        archived: Boolean(engagement.archivedAt),
      });
    }
  }

  const fitnessPlans = await db.fitnessPlans.toArray();
  for (const item of fitnessPlans) {
    if (visible(item) && matches(item.name, item.notes, item.schedule)) {
      results.push({
        id: item.id,
        module: "健身计划",
        title: item.name,
        subtitle: "训练计划",
        path: "/fitness",
        archived: Boolean(item.archivedAt),
      });
    }
  }
  const exercises = await db.exercises.toArray();
  for (const item of exercises) {
    if (visible(item) && matches(item.name, item.notes)) {
      results.push({
        id: item.id,
        module: "健身计划",
        title: item.name,
        subtitle: "训练动作",
        path: "/fitness",
        archived: Boolean(item.archivedAt),
      });
    }
  }
  const fitnessSessions = await db.fitnessSessions.toArray();
  for (const item of fitnessSessions) {
    if (visible(item) && matches(item.title, item.cardio, item.stretch)) {
      results.push({
        id: item.id,
        module: "健身计划",
        title: item.title,
        subtitle: `${item.date} · 训练记录`,
        path: `/fitness?session=${encodeURIComponent(item.id)}`,
        archived: Boolean(item.archivedAt),
      });
    }
  }

  const meals = await db.mealEntries.toArray();
  for (const item of meals) {
    if (visible(item) && matches(item.title)) {
      results.push({
        id: item.id,
        module: "饮食计划",
        title: item.title,
        subtitle: `${item.date} · 饮食记录`,
        path: "/diet",
        archived: Boolean(item.archivedAt),
      });
    }
  }
  const recipes = await db.recipes.toArray();
  for (const item of recipes) {
    if (visible(item) && matches(item.name, item.ingredients)) {
      results.push({
        id: item.id,
        module: "饮食计划",
        title: item.name,
        subtitle: "本地食谱",
        path: "/diet",
        archived: Boolean(item.archivedAt),
      });
    }
  }

  const games = await db.games.toArray();
  for (const game of games) {
    if (visible(game) && matches(game.title, game.platform, game.notes)) {
      results.push({
        id: game.id,
        module: "游戏娱乐",
        title: game.title,
        subtitle: `${game.platform} · ${game.status}`,
        path: `/games?game=${encodeURIComponent(game.id)}`,
        archived: Boolean(game.archivedAt),
      });
    }
  }

  const books = await db.readingBooks.toArray();
  for (const book of books) {
    if (visible(book) && matches(book.title, book.author, book.category, book.review)) {
      results.push({
        id: book.id,
        module: "阅读",
        title: book.title,
        subtitle: `${book.author || "未知作者"} · ${book.status}`,
        path: "/reading",
        archived: Boolean(book.archivedAt),
      });
    }
  }
  const readingNotes = await db.readingNotes.toArray();
  for (const note of readingNotes) {
    if (visible(note) && matches(note.content)) {
      const book = books.find((item) => item.id === note.bookId);
      results.push({
        id: note.id,
        module: "阅读",
        title: `读书笔记 · ${book?.title ?? "未知书籍"}`,
        subtitle: note.page ? `第 ${note.page} 页` : note.content.slice(0, 50),
        path: "/reading",
        archived: Boolean(note.archivedAt),
      });
    }
  }

  return results.slice(0, 100);
}
