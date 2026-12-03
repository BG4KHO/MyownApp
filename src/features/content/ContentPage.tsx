import {
  DndContext,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { db } from "../../db/database";
import { analyzeContent } from "../../domain/content/analytics";
import {
  archiveContentItem,
  changeContentStage,
  contentStages,
  createContentItem,
  deleteContentItem,
  updateContentItem,
} from "../../domain/content/service";
import type { ContentItem, ContentStage } from "../../domain/types";
import { nowIso } from "../../domain/types";
import { useAutoSave } from "../../shared/hooks/useAutoSave";
import { Drawer } from "../../shared/components/Drawer";
import { DeleteAction } from "../../shared/components/DeleteAction";
import { EmptyState } from "../../shared/components/EmptyState";
import { Modal } from "../../shared/components/Modal";
import { PageHeader } from "../../shared/components/PageHeader";
import { SaveStatus } from "../../shared/components/SaveStatus";
import { useToast } from "../../shared/components/ToastProvider";
import { ContentAnalyticsChart } from "./ContentAnalyticsChart";

function ContentCard({
  item,
  onOpen,
}: {
  item: ContentItem;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: item.id,
  });
  return (
    <article
      className="pipeline-card"
      ref={setNodeRef}
      style={
        transform
          ? {
              transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
            }
          : undefined
      }
    >
      <button
        aria-label={`拖动内容：${item.title || "未命名内容"}`}
        className="drag-handle"
        type="button"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <button className="card-open" onClick={onOpen} type="button">
        <span>{item.platform} · {item.format}</span>
        <strong>{item.title || "未命名内容"}</strong>
        <small>
          {item.plannedPublishDate
            ? `计划 ${item.plannedPublishDate}`
            : "尚未安排发布时间"}
        </small>
      </button>
    </article>
  );
}

function ContentColumn({
  stage,
  items,
  onOpen,
}: {
  stage: { id: ContentStage; label: string };
  items: ContentItem[];
  onOpen: (item: ContentItem) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: stage.id });
  return (
    <section className={`pipeline-column${isOver ? " drag-over" : ""}`} ref={setNodeRef}>
      <header>
        <strong>{stage.label}</strong>
        <span>{items.length}</span>
      </header>
      <div className="pipeline-card-list">
        {items.map((item) => (
          <ContentCard item={item} key={item.id} onOpen={() => onOpen(item)} />
        ))}
        {!items.length ? <p className="period-empty">拖入内容</p> : null}
      </div>
    </section>
  );
}

function ContentEditor({
  item,
  onClose,
}: {
  item: ContentItem;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(item);
  const { notify } = useToast();

  const autoSave = useAutoSave({
    value: draft,
    onSave: async (value) => {
      await updateContentItem(value.id, {
        ...value,
        publishedAt:
          value.stage === "published"
            ? value.publishedAt ?? nowIso()
            : value.publishedAt,
      });
    },
    delay: 550,
  });

  const setField = <K extends keyof ContentItem>(key: K, value: ContentItem[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const closeDrawer = () => {
    void autoSave.flush().finally(onClose);
  };

  return (
    <Drawer open title={item.title || "内容详情"} onClose={closeDrawer}>
      <div className="drawer-toolbar">
        <SaveStatus state={autoSave.state} />
        <div className="inline-actions">
          <button
            className="quiet-button"
            onClick={() =>
              void archiveContentItem(item.id).then(() => {
                notify({ message: "内容已归档" });
                onClose();
              })
            }
            type="button"
          >
            归档
          </button>
          <DeleteAction
            targetName={item.title || "自媒体内容"}
            onDelete={() => deleteContentItem(item.id)}
            onDeleted={onClose}
          />
        </div>
      </div>
      <div className="form-grid">
        <label className="field span-2">
          标题
          <input
            value={draft.title}
            onChange={(event) => setField("title", event.target.value)}
          />
        </label>
        <label className="field">
          平台
          <input
            value={draft.platform}
            onChange={(event) => setField("platform", event.target.value)}
          />
        </label>
        <label className="field">
          内容形式
          <input
            value={draft.format}
            onChange={(event) => setField("format", event.target.value)}
          />
        </label>
        <label className="field">
          阶段
          <select
            value={draft.stage}
            onChange={(event) =>
              setField("stage", event.target.value as ContentStage)
            }
          >
            {contentStages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          计划发布日期
          <input
            type="date"
            value={draft.plannedPublishDate ?? ""}
            onChange={(event) =>
              setField("plannedPublishDate", event.target.value || null)
            }
          />
        </label>
        <label className="field span-2">
          钩子
          <textarea
            rows={3}
            value={draft.hook}
            onChange={(event) => setField("hook", event.target.value)}
          />
        </label>
        <label className="field span-2">
          大纲
          <textarea
            rows={5}
            value={draft.outline}
            onChange={(event) => setField("outline", event.target.value)}
          />
        </label>
        <label className="field span-2">
          正文
          <textarea
            className="editor-textarea"
            rows={12}
            value={draft.body}
            onChange={(event) => setField("body", event.target.value)}
          />
        </label>
        <label className="field span-2">
          素材清单
          <textarea
            rows={3}
            value={draft.materials}
            onChange={(event) => setField("materials", event.target.value)}
          />
        </label>
        {draft.stage === "published" ? (
          <>
            <label className="field">
              播放量
              <input
                min="0"
                type="number"
                value={draft.viewCount ?? 0}
                onChange={(event) =>
                  setField("viewCount", Math.max(0, Number(event.target.value)))
                }
              />
            </label>
            <label className="field">
              点赞
              <input
                min="0"
                type="number"
                value={draft.likeCount ?? 0}
                onChange={(event) =>
                  setField("likeCount", Math.max(0, Number(event.target.value)))
                }
              />
            </label>
            <label className="field">
              评论
              <input
                min="0"
                type="number"
                value={draft.commentCount ?? 0}
                onChange={(event) =>
                  setField("commentCount", Math.max(0, Number(event.target.value)))
                }
              />
            </label>
            <label className="field">
              分享
              <input
                min="0"
                type="number"
                value={draft.shareCount ?? 0}
                onChange={(event) =>
                  setField("shareCount", Math.max(0, Number(event.target.value)))
                }
              />
            </label>
            <label className="field">
              收藏
              <input
                min="0"
                type="number"
                value={draft.favoriteCount ?? 0}
                onChange={(event) =>
                  setField("favoriteCount", Math.max(0, Number(event.target.value)))
                }
              />
            </label>
            <label className="field span-2">
              表现备注
              <textarea
                rows={3}
                value={draft.metrics}
                onChange={(event) => setField("metrics", event.target.value)}
              />
            </label>
            <label className="field span-2">
              发布复盘
              <textarea
                rows={4}
                value={draft.retrospective}
                onChange={(event) => setField("retrospective", event.target.value)}
              />
            </label>
          </>
        ) : null}
      </div>
      <button
        className="primary-button drawer-save"
        onClick={() => void autoSave.flush()}
        type="button"
      >
        立即保存
      </button>
    </Drawer>
  );
}

export function ContentPage() {
  const [view, setView] = useState<"pipeline" | "calendar" | "analytics">(
    "pipeline",
  );
  const [platformFilter, setPlatformFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSnapshot, setSelectedSnapshot] = useState<ContentItem | null>(
    null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newPlatform, setNewPlatform] = useState("公众号");
  const [newDate, setNewDate] = useState("");
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const items = useLiveQuery(
    () =>
      db.contentItems
        .toArray()
        .then((rows) =>
          rows.filter((item) => !item.deletedAt && !item.archivedAt),
        ),
    [],
  );
  const visibleItems =
    items?.filter(
      (item) => platformFilter === "all" || item.platform === platformFilter,
    ) ?? [];
  const platforms = Array.from(new Set(items?.map((item) => item.platform) ?? []));
  const selected =
    items?.find(
      (item) =>
        item.id === selectedId || item.id === searchParams.get("open"),
    ) ??
    (selectedSnapshot &&
    (selectedSnapshot.id === selectedId ||
      selectedSnapshot.id === searchParams.get("open"))
      ? selectedSnapshot
      : null);
  const scheduled = visibleItems
    .filter((item) => item.plannedPublishDate)
    .sort((a, b) =>
      String(a.plannedPublishDate).localeCompare(String(b.plannedPublishDate)),
    );

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || !contentStages.some((stage) => stage.id === over.id)) return;
    await changeContentStage(String(active.id), over.id as ContentStage);
  };

  const create = async () => {
    if (!newTitle.trim()) return;
    await createContentItem({
      title: newTitle,
      platform: newPlatform,
      plannedPublishDate: newDate || null,
    });
    setNewTitle("");
    setNewDate("");
    setCreateOpen(false);
    notify({ message: "内容已创建" });
  };

  return (
    <>
      <PageHeader
        eyebrow="CONTENT"
        title="自媒体"
        description="从灵感到发布，每一步都留下内容资产与复盘。"
        actions={
          <button className="primary-button" onClick={() => setCreateOpen(true)}>
            新建内容
          </button>
        }
      />

      <div className="module-toolbar">
        <div className="segmented">
          <button
            className={view === "pipeline" ? "active" : ""}
            onClick={() => setView("pipeline")}
            type="button"
          >
            内容流水线
          </button>
          <button
            className={view === "calendar" ? "active" : ""}
            onClick={() => setView("calendar")}
            type="button"
          >
            发布日历
          </button>
          <button
            className={view === "analytics" ? "active" : ""}
            onClick={() => setView("analytics")}
            type="button"
          >
            发布数据
          </button>
        </div>
        <select
          aria-label="平台筛选"
          onChange={(event) => setPlatformFilter(event.target.value)}
          value={platformFilter}
        >
          <option value="all">全部平台</option>
          {platforms.map((platform) => (
            <option key={platform} value={platform}>
              {platform}
            </option>
          ))}
        </select>
      </div>

      {!items?.length ? (
        <EmptyState
          title="还没有内容项目"
          description="从一个选题开始，或者把灵感从收件箱转换到自媒体。"
          action={
            <button className="primary-button" onClick={() => setCreateOpen(true)}>
              创建第一条内容
            </button>
          }
        />
      ) : view === "pipeline" ? (
        <DndContext onDragEnd={(event) => void handleDragEnd(event)}>
          <div className="pipeline-grid">
            {contentStages.map((stage) => (
              <ContentColumn
                items={visibleItems.filter((item) => item.stage === stage.id)}
                key={stage.id}
                onOpen={(item) => {
                  setSelectedId(item.id);
                  setSelectedSnapshot(item);
                }}
                stage={stage}
              />
            ))}
          </div>
        </DndContext>
      ) : view === "calendar" ? (
        <div className="calendar-list">
          {scheduled.map((item) => (
            <button
              className="calendar-row"
              key={item.id}
              onClick={() => {
                setSelectedId(item.id);
                setSelectedSnapshot(item);
              }}
              type="button"
            >
              <time>{item.plannedPublishDate}</time>
              <strong>{item.title}</strong>
              <span>{item.platform} · {
                contentStages.find((stage) => stage.id === item.stage)?.label
              }</span>
            </button>
          ))}
          {!scheduled.length ? (
            <EmptyState
              title="近期没有发布安排"
              description="为内容设置计划发布日期后会显示在这里。"
            />
          ) : null}
        </div>
      ) : (
        <ContentAnalyticsChart analytics={analyzeContent(visibleItems)} />
      )}

      <Modal open={createOpen} title="新建内容" onClose={() => setCreateOpen(false)}>
        <div className="form-grid">
          <label className="field span-2">
            标题
            <input
              autoFocus
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
            />
          </label>
          <label className="field">
            平台
            <input
              value={newPlatform}
              onChange={(event) => setNewPlatform(event.target.value)}
            />
          </label>
          <label className="field">
            计划发布日期
            <input
              type="date"
              value={newDate}
              onChange={(event) => setNewDate(event.target.value)}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setCreateOpen(false)}>
            取消
          </button>
          <button className="primary-button" disabled={!newTitle.trim()} onClick={() => void create()}>
            创建
          </button>
        </div>
      </Modal>

      {selected ? (
        <ContentEditor
          item={selected}
          key={selected.id}
          onClose={() => {
            setSelectedId(null);
            setSelectedSnapshot(null);
            setSearchParams({}, { replace: true });
          }}
        />
      ) : null}
    </>
  );
}
