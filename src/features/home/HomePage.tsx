import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { listOpenInboxNotes } from "../../domain/inbox/service";
import { dateKeyFromDate } from "../../domain/dates";
import { listTodayItems, periodForTime } from "../../domain/today/service";
import { QuickCaptureForm } from "../inbox/QuickCaptureForm";
import { EmptyState } from "../../shared/components/EmptyState";
import { PageHeader } from "../../shared/components/PageHeader";
import { SectionCard } from "../../shared/components/SectionCard";
import { db } from "../../db/database";

export function HomePage() {
  const day = dateKeyFromDate(new Date());
  const todayItems = useLiveQuery(() => listTodayItems(day), [day]);
  const inboxNotes = useLiveQuery(() => listOpenInboxNotes(), []);
  const contentSummary = useLiveQuery(
    async () => {
      const item = (await db.contentItems.toArray())
        .filter(
          (row) =>
            !row.deletedAt &&
            !row.archivedAt &&
            row.stage !== "published",
        )
        .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))[0];
      return item ? { id: item.id, title: item.title } : null;
    },
    [],
    null,
  );
  const devSummary = useLiveQuery(
    async () => {
      const item = (await db.devIssues.toArray())
        .filter(
          (row) =>
            !row.deletedAt &&
            !row.archivedAt &&
            ["doing", "verify"].includes(row.status),
        )
        .sort((a, b) => {
          if (a.priority !== b.priority) {
            return a.priority === "high" ? -1 : 1;
          }
          return b.updatedAt.localeCompare(a.updatedAt);
        })[0];
      return item ? { id: item.id, title: item.title } : null;
    },
    [],
    null,
  );
  const consultingSummary = useLiveQuery(
    async () => {
      const item = (await db.consultingFollowUps.toArray())
        .filter((row) => !row.deletedAt && !row.completedAt)
        .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0];
      return item ? { id: item.id, title: item.title } : null;
    },
    [],
    null,
  );
  const fitnessSummary = useLiveQuery(
    async () => {
      const item = (await db.fitnessSessions.toArray())
        .filter((row) => !row.deletedAt)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      return item ? { id: item.id, title: item.title } : null;
    },
    [],
    null,
  );
  const dietSummary = useLiveQuery(
    async () => {
      const item = (await db.mealEntries.where("date").equals(day).toArray())
        .filter((row) => !row.deletedAt)
        .sort((a, b) => a.mealType.localeCompare(b.mealType))[0];
      return item ? { id: item.id, title: item.title } : null;
    },
    [day],
    null,
  );
  const gameSummary = useLiveQuery(
    async () => {
      const item = (await db.games.toArray())
        .filter((row) => !row.deletedAt && !row.archivedAt)
        .sort((a, b) => {
          if (a.nextToPlay !== b.nextToPlay) return a.nextToPlay ? -1 : 1;
          return a.priority - b.priority;
        })[0];
      return item ? { id: item.id, title: item.title } : null;
    },
    [],
    null,
  );
  const readingSummary = useLiveQuery(
    async () => {
      const item = (await db.readingBooks.toArray())
        .filter((row) => !row.deletedAt)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      return item ? { id: item.id, title: item.title } : null;
    },
    [],
    null,
  );
  const focusItems =
    todayItems
      ?.filter((item) => item.priority === "focus" && !item.completedAt)
      .sort((a, b) => (a.focusRank ?? 0) - (b.focusRank ?? 0)) ?? [];
  const otherItems =
    todayItems?.filter((item) => !item.completedAt && item.priority !== "focus") ??
    [];
  const todayTotal = todayItems?.length ?? 0;
  const todayCompleted =
    todayItems?.filter((item) => Boolean(item.completedAt)).length ?? 0;
  const todayPercent = todayTotal
    ? Math.round((todayCompleted / todayTotal) * 100)
    : 0;

  return (
    <>
      <PageHeader
        eyebrow="TODAY"
        title="今天，从最重要的事情开始"
        description={`${new Intl.DateTimeFormat("zh-CN", {
          month: "long",
          day: "numeric",
          weekday: "long",
        }).format(new Date())} · 先处理真正重要的事，再让各模块保持可见。`}
        actions={
          <Link className="primary-button text-button" to="/today">
            打开今日计划
          </Link>
        }
      />

      <section className="today-progress-overview" aria-label="今日完成进度">
        <header>
          <div>
            <span className="eyebrow">TODAY PROGRESS</span>
            <strong>今日进度</strong>
          </div>
          <b>{todayPercent}%</b>
        </header>
        <div
          aria-label="今日任务完成百分比"
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={todayPercent}
          className="today-progress-track"
          role="progressbar"
        >
          <i style={{ width: `${todayPercent}%` }} />
        </div>
        <footer>
          <span>
            已完成 {todayCompleted} / {todayTotal} 项
          </span>
          <span>
            {todayTotal
              ? todayPercent === 100
                ? "今天的安排已经完成"
                : `还有 ${todayTotal - todayCompleted} 项待处理`
              : "今天还没有安排"}
          </span>
        </footer>
      </section>

      <div className="home-grid">
        <SectionCard
          className="home-focus"
          meta={inboxNotes ? `${inboxNotes.length} 条待处理备忘` : null}
          title="今日最重要的三件事"
        >
          {focusItems.length ? (
            <ol className="focus-list">
              {focusItems.map((item, index) => (
                <li key={item.id}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.startTime ?? "未安排时间"}</small>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              title="还没有设置今日重点"
              description="在今日计划中最多标记三件最重要的事。"
              action={
                <Link className="quiet-button text-button" to="/today">
                  去设置
                </Link>
              }
            />
          )}
        </SectionCard>

        <SectionCard title="快速备忘">
          <QuickCaptureForm />
        </SectionCard>

        <SectionCard title="今日时间安排">
          {todayItems?.length ? (
            <div className="home-timeline">
              {otherItems.map((item) => (
                <div className="timeline-row" key={item.id}>
                  <span className="timeline-period">
                    {periodForTime(item.startTime) === "morning"
                      ? "上午"
                      : periodForTime(item.startTime) === "afternoon"
                        ? "下午"
                        : "晚上"}
                  </span>
                  <strong>{item.title}</strong>
                  <time>{item.startTime ?? "待安排"}</time>
                </div>
              ))}
              {otherItems.length === 0 ? (
                <p className="muted inline-empty">今天的其余安排已经清空。</p>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title="今天还没有安排"
              description="从收件箱引入事项，或直接创建今日安排。"
            />
          )}
        </SectionCard>

        <SectionCard title="模块摘要">
          <div className="summary-grid">
            {[
              {
                name: "自媒体",
                to: contentSummary
                  ? `/content?open=${encodeURIComponent(contentSummary.id)}`
                  : "/content",
                detail: contentSummary?.title ?? "暂无待推进内容",
              },
              {
                name: "开发工作",
                to: devSummary
                  ? `/development?issue=${encodeURIComponent(devSummary.id)}`
                  : "/development",
                detail: devSummary?.title ?? "暂无进行中的开发事项",
              },
              {
                name: "咨询工作",
                to: consultingSummary
                  ? `/consulting?followup=${encodeURIComponent(consultingSummary.id)}`
                  : "/consulting",
                detail: consultingSummary?.title ?? "暂无近期咨询跟进",
              },
              {
                name: "健身计划",
                to: fitnessSummary
                  ? `/fitness?session=${encodeURIComponent(fitnessSummary.id)}`
                  : "/fitness",
                detail: fitnessSummary?.title ?? "尚未安排训练",
              },
              {
                name: "饮食计划",
                to: "/diet",
                detail: dietSummary?.title ?? "尚未安排今日饮食",
              },
              {
                name: "游戏娱乐",
                to: gameSummary
                  ? `/games?game=${encodeURIComponent(gameSummary.id)}`
                  : "/games",
                detail: gameSummary?.title ?? "尚未标记下次要继续玩的游戏",
              },
              {
                name: "阅读",
                to: "/reading",
                detail: readingSummary?.title ?? "尚未添加书籍",
              },
            ].map((module) => (
              <Link className="summary-card" key={module.name} to={module.to}>
                <span>{module.name}</span>
                <strong>{module.detail}</strong>
                <small>进入模块 →</small>
              </Link>
            ))}
          </div>
        </SectionCard>
      </div>
    </>
  );
}
