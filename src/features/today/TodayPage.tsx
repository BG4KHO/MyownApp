import {
  DndContext,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../../db/database";
import { addDays, dateKeyFromDate, formatDateLabel, previousDate } from "../../domain/dates";
import {
  completeTodayItem,
  copyTodayItems,
  createTodayItem,
  listTodayItems,
  moveTodayItemToPeriod,
  periodForTime,
  resolveCarryOver,
  saveDailyReview,
  setTodayFocus,
  updateTodayItem,
  type TimePeriod,
} from "../../domain/today/service";
import { nowIso, type TodayItem } from "../../domain/types";
import { useAutoSave } from "../../shared/hooks/useAutoSave";
import { EmptyState } from "../../shared/components/EmptyState";
import { PageHeader } from "../../shared/components/PageHeader";
import { SaveStatus } from "../../shared/components/SaveStatus";
import { SectionCard } from "../../shared/components/SectionCard";
import { useToast } from "../../shared/components/ToastProvider";
import { sourcePath } from "../../shared/utils/sourcePath";

const periods: Array<{ id: TimePeriod; label: string }> = [
  { id: "morning", label: "上午" },
  { id: "afternoon", label: "下午" },
  { id: "evening", label: "晚上" },
];

function DraggableTodayItem({
  item,
  onToggle,
  onFocus,
  onDelete,
}: {
  item: TodayItem;
  onToggle: () => void;
  onFocus: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: item.id,
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <article
      className={`today-item${item.completedAt ? " completed" : ""}`}
      ref={setNodeRef}
      style={style}
    >
      <button
        aria-label={item.completedAt ? "重新打开事项" : "完成事项"}
        className="check-button"
        onClick={onToggle}
        type="button"
      >
        {item.completedAt ? "✓" : ""}
      </button>
      <div className="today-item-main" {...listeners} {...attributes}>
        <strong>{item.title}</strong>
        <div className="today-item-meta">
          <span>{item.startTime ?? "未安排时间"}</span>
          {item.sourceKind ? (
            <Link to={sourcePath(item.sourceKind, item.sourceId)}>
              来源：{item.sourceLabel || item.sourceKind}
            </Link>
          ) : null}
        </div>
      </div>
      <button
        aria-label={item.priority === "focus" ? "取消今日重点" : "设为今日重点"}
        className={`focus-button${item.priority === "focus" ? " active" : ""}`}
        onClick={onFocus}
        type="button"
      >
        {item.priority === "focus" ? "重点" : "设为重点"}
      </button>
      <button aria-label="删除事项" className="icon-button" onClick={onDelete} type="button">
        ×
      </button>
    </article>
  );
}

function PeriodColumn({
  period,
  items,
  onToggle,
  onFocus,
  onDelete,
}: {
  period: { id: TimePeriod; label: string };
  items: TodayItem[];
  onToggle: (item: TodayItem) => void;
  onFocus: (item: TodayItem) => void;
  onDelete: (item: TodayItem) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: period.id });
  return (
    <section className={`period-column${isOver ? " drag-over" : ""}`} ref={setNodeRef}>
      <header>
        <span>{period.label}</span>
        <small>{items.length} 项</small>
      </header>
      {items.length ? (
        items.map((item) => (
          <DraggableTodayItem
            item={item}
            key={item.id}
            onDelete={() => onDelete(item)}
            onFocus={() => onFocus(item)}
            onToggle={() => onToggle(item)}
          />
        ))
      ) : (
        <p className="period-empty">拖入或新建事项</p>
      )}
    </section>
  );
}

export function TodayPage() {
  const [selectedDate, setSelectedDate] = useState(dateKeyFromDate(new Date()));
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState<TimePeriod>("morning");
  const [summary, setSummary] = useState("");
  const [tomorrowFirst, setTomorrowFirst] = useState("");
  const lastReviewVersion = useRef<string | null>(null);
  const { notify } = useToast();

  const items = useLiveQuery(() => listTodayItems(selectedDate), [selectedDate]);
  const carryOverItems = useLiveQuery(
    () => listTodayItems(previousDate(selectedDate)),
    [selectedDate],
  );
  const review = useLiveQuery(
    async () => {
      const rows = await db.dailyReviews.where("date").equals(selectedDate).toArray();
      return rows.find((row) => !row.deletedAt) ?? null;
    },
    [selectedDate],
  );

  useEffect(() => {
    const version = review?.updatedAt ?? `${selectedDate}-empty`;
    if (lastReviewVersion.current === version) return;
    lastReviewVersion.current = version;
    setSummary(review?.summary ?? "");
    setTomorrowFirst(review?.tomorrowFirst ?? "");
  }, [review, selectedDate]);

  const reviewValue = useMemo(
    () => ({ summary, tomorrowFirst }),
    [summary, tomorrowFirst],
  );
  const autoSave = useAutoSave({
    value: reviewValue,
    enabled: Boolean(review || summary || tomorrowFirst),
    onSave: async (value) => {
      const saved = await saveDailyReview(
        selectedDate,
        value.summary,
        value.tomorrowFirst,
      );
      lastReviewVersion.current = saved.updatedAt;
    },
  });

  const groupedItems = items?.filter((item) => !item.completedAt) ?? [];
  const completedItems = items?.filter((item) => item.completedAt) ?? [];
  const pendingCarryOver =
    carryOverItems?.filter((item) => !item.completedAt) ?? [];

  const addItem = async () => {
    if (!title.trim()) return;
    const defaults =
      period === "morning"
        ? ["09:00", "10:00"]
        : period === "afternoon"
          ? ["14:00", "15:00"]
          : ["19:00", "20:00"];
    await createTodayItem(selectedDate, {
      title,
      startTime: defaults[0],
      endTime: defaults[1],
    });
    setTitle("");
  };

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || !periods.some((candidate) => candidate.id === over.id)) return;
    await moveTodayItemToPeriod(String(active.id), over.id as TimePeriod);
  };

  const handleDelete = async (item: TodayItem) => {
    await updateTodayItem(item.id, { deletedAt: nowIso() });
    notify({
      message: "事项已移入回收站",
      actionLabel: "撤销",
      onAction: () => void updateTodayItem(item.id, { deletedAt: null }),
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="PLAN"
        title="今日计划"
        description="安排时间、建立今日重点，并让未完成事项有明确去向。"
        actions={
          <div className="inline-actions">
            <input
              aria-label="选择计划日期"
              className="date-input"
              onChange={(event) => setSelectedDate(event.target.value)}
              type="date"
              value={selectedDate}
            />
            <button
              className="quiet-button"
              onClick={() => setSelectedDate(dateKeyFromDate(new Date()))}
              type="button"
            >
              回到今天
            </button>
            <button
              className="primary-button"
              onClick={() =>
                void copyTodayItems(selectedDate, addDays(selectedDate, 1)).then(() =>
                  notify({ message: "已复制到明天" }),
                )
              }
              type="button"
            >
              复制到明天
            </button>
          </div>
        }
      />

      <div className="today-layout">
        <div className="today-main">
          <div className="day-caption">
            <strong>{formatDateLabel(selectedDate)}</strong>
            <span>{items?.length ?? 0} 项安排</span>
          </div>

          <form
            className="add-today-form"
            onSubmit={(event) => {
              event.preventDefault();
              void addItem();
            }}
          >
            <input
              aria-label="新事项标题"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="添加今天的安排…"
              value={title}
            />
            <select
              aria-label="新事项时间段"
              onChange={(event) => setPeriod(event.target.value as TimePeriod)}
              value={period}
            >
              {periods.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.label}
                </option>
              ))}
            </select>
            <button className="primary-button" disabled={!title.trim()} type="submit">
              添加
            </button>
          </form>

          <DndContext onDragEnd={(event) => void handleDragEnd(event)}>
            <div className="period-grid">
              {periods.map((candidate) => (
                <PeriodColumn
                  items={groupedItems.filter(
                    (item) => periodForTime(item.startTime) === candidate.id,
                  )}
                  key={candidate.id}
                  onDelete={(item) => void handleDelete(item)}
                  onFocus={(item) =>
                    void setTodayFocus(item.id, item.priority !== "focus").catch((error) =>
                      notify({
                        message:
                          error instanceof Error ? error.message : "无法设置今日重点",
                      }),
                    )
                  }
                  onToggle={(item) => void completeTodayItem(item.id)}
                  period={candidate}
                />
              ))}
            </div>
          </DndContext>

          {completedItems.length ? (
            <SectionCard title="已完成">
              <div className="completed-list">
                {completedItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => void completeTodayItem(item.id)}
                    type="button"
                  >
                    <span>✓</span>
                    {item.title}
                  </button>
                ))}
              </div>
            </SectionCard>
          ) : null}
        </div>

        <aside className="today-side">
          {pendingCarryOver.length ? (
            <SectionCard title="昨日未完成">
              <div className="carry-list">
                {pendingCarryOver.map((item) => (
                  <div key={item.id}>
                    <strong>{item.title}</strong>
                    <div className="inline-actions wrap">
                      <button
                        className="quiet-button"
                        onClick={() =>
                          void resolveCarryOver(item.id, "complete", selectedDate)
                        }
                        type="button"
                      >
                        完成
                      </button>
                      <button
                        className="quiet-button"
                        onClick={() =>
                          void resolveCarryOver(item.id, "move", selectedDate)
                        }
                        type="button"
                      >
                        顺延
                      </button>
                      <button
                        className="quiet-button"
                        onClick={() =>
                          void resolveCarryOver(item.id, "abandon", selectedDate)
                        }
                        type="button"
                      >
                        放弃
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          ) : null}

          <SectionCard
            meta={<SaveStatus state={autoSave.state} />}
            title="日终复盘"
          >
            <div className="review-form">
              <label>
                今天完成了什么
                <textarea
                  onChange={(event) => setSummary(event.target.value)}
                  onBlur={() => void autoSave.flush()}
                  rows={4}
                  value={summary}
                />
              </label>
              <label>
                明天首先做什么
                <textarea
                  onChange={(event) => setTomorrowFirst(event.target.value)}
                  onBlur={() => void autoSave.flush()}
                  rows={3}
                  value={tomorrowFirst}
                />
              </label>
            </div>
          </SectionCard>

          {!items?.length && !pendingCarryOver.length ? (
            <EmptyState
              title="这一天还是空的"
              description="创建一条安排，或者从其他模块引入事项。"
            />
          ) : null}
        </aside>
      </div>
    </>
  );
}
