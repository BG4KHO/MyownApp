import {
  DndContext,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { db } from "../../db/database";
import {
  archiveDevProject,
  changeDevIssueStatus,
  createDevIssue,
  createDevProject,
  deleteDevIssue,
  deleteDevProject,
  devStatuses,
  issueKindLabel,
  issuePriorityLabel,
  issueTimerMs,
  pauseIssueTimer,
  startIssueTimer,
  updateDevIssue,
} from "../../domain/development/service";
import {
  nowIso,
  type DevIssue,
  type DevIssueKind,
  type DevIssueStatus,
} from "../../domain/types";
import { useAutoSave } from "../../shared/hooks/useAutoSave";
import { Drawer } from "../../shared/components/Drawer";
import { DeleteAction } from "../../shared/components/DeleteAction";
import { EmptyState } from "../../shared/components/EmptyState";
import { Modal } from "../../shared/components/Modal";
import { PageHeader } from "../../shared/components/PageHeader";
import { SaveStatus } from "../../shared/components/SaveStatus";
import { useToast } from "../../shared/components/ToastProvider";

function formatDuration(ms: number) {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function IssueCard({
  issue,
  onOpen,
}: {
  issue: DevIssue;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: issue.id,
  });
  return (
    <article
      className="issue-card"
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
        aria-label={`拖动事项：${issue.title}`}
        className="drag-handle"
        type="button"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <button className="card-open" onClick={onOpen} type="button">
        <div>
          <span className={`kind-badge ${issue.kind}`}>{issueKindLabel(issue.kind)}</span>
          <span className={`priority-dot ${issue.priority}`} />
        </div>
        <strong>{issue.title}</strong>
        {issue.runningSince ? <small className="running">计时中</small> : null}
      </button>
    </article>
  );
}

function IssueColumn({
  status,
  issues,
  onOpen,
}: {
  status: { id: DevIssueStatus; label: string };
  issues: DevIssue[];
  onOpen: (issue: DevIssue) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: status.id });
  return (
    <section className={`issue-column${isOver ? " drag-over" : ""}`} ref={setNodeRef}>
      <header>
        <strong>{status.label}</strong>
        <span>{issues.length}</span>
      </header>
      <div className="issue-card-list">
        {issues.map((issue) => (
          <IssueCard issue={issue} key={issue.id} onOpen={() => onOpen(issue)} />
        ))}
        {!issues.length ? <p className="period-empty">拖入事项</p> : null}
      </div>
    </section>
  );
}

function IssueEditor({
  issue,
  onClose,
}: {
  issue: DevIssue;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(issue);
  const [tick, setTick] = useState(() => Date.now());
  const autoSave = useAutoSave({
    value: draft,
    onSave: async (value) => {
      await updateDevIssue(value.id, {
        title: value.title,
        kind: value.kind,
        status: value.status,
        priority: value.priority,
        acceptance: value.acceptance,
        notes: value.notes,
        localPath: value.localPath,
        completedAt:
          value.status === "done" ? value.completedAt ?? nowIso() : null,
      });
    },
    delay: 500,
  });

  useEffect(() => {
    if (!issue.runningSince) return;
    const timer = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [issue.runningSince]);

  const setField = <K extends keyof DevIssue>(key: K, value: DevIssue[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const toggleTimer = async () => {
    await autoSave.flush();
    if (issue.runningSince) {
      await pauseIssueTimer(issue.id);
    } else {
      await startIssueTimer(issue.id);
    }
  };
  const closeDrawer = () => {
    void autoSave.flush().finally(onClose);
  };

  return (
    <Drawer open title={issue.title || "开发事项"} onClose={closeDrawer}>
      <div className="drawer-toolbar">
        <SaveStatus state={autoSave.state} />
        <div className="inline-actions">
          <button className="primary-button" onClick={() => void toggleTimer()} type="button">
            {issue.runningSince ? "暂停计时" : "开始计时"}
          </button>
          <DeleteAction
            targetName={issue.title || "开发事项"}
            onDelete={() => deleteDevIssue(issue.id)}
            onDeleted={onClose}
          />
        </div>
      </div>
      <div className="timer-panel">
        <span>累计工时</span>
        <strong>{formatDuration(issueTimerMs(issue, tick))}</strong>
        {issue.runningSince ? <small>正在计时 · 关闭页面后仍会保留</small> : null}
      </div>
      <div className="form-grid">
        <label className="field span-2">
          标题
          <input value={draft.title} onChange={(event) => setField("title", event.target.value)} />
        </label>
        <label className="field">
          类型
          <select
            value={draft.kind}
            onChange={(event) => setField("kind", event.target.value as DevIssueKind)}
          >
            <option value="requirement">需求</option>
            <option value="task">任务</option>
            <option value="bug">Bug</option>
            <option value="verification">验证</option>
          </select>
        </label>
        <label className="field">
          阶段
          <select
            value={draft.status}
            onChange={(event) => {
              const status = event.target.value as DevIssueStatus;
              setField("status", status);
              if (status === "done") setField("completedAt", nowIso());
            }}
          >
            {devStatuses.map((status) => (
              <option key={status.id} value={status.id}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          优先级
          <select
            value={draft.priority}
            onChange={(event) =>
              setField("priority", event.target.value as DevIssue["priority"])
            }
          >
            <option value="low">低</option>
            <option value="medium">中</option>
            <option value="high">高</option>
          </select>
        </label>
        <label className="field span-2">
          验收条件
          <textarea
            rows={4}
            value={draft.acceptance}
            onChange={(event) => setField("acceptance", event.target.value)}
          />
        </label>
        <label className="field span-2">
          技术笔记
          <textarea
            rows={8}
            value={draft.notes}
            onChange={(event) => setField("notes", event.target.value)}
          />
        </label>
        <label className="field span-2">
          关联本地路径
          <input
            value={draft.localPath}
            onChange={(event) => setField("localPath", event.target.value)}
          />
        </label>
      </div>
    </Drawer>
  );
}

export function DevelopmentPage() {
  const [projectId, setProjectId] = useState("");
  const [view, setView] = useState<"board" | "list" | "log">("board");
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [selectedIssueSnapshot, setSelectedIssueSnapshot] =
    useState<DevIssue | null>(null);
  const [projectModal, setProjectModal] = useState(false);
  const [issueModal, setIssueModal] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectPath, setProjectPath] = useState("");
  const [issueTitle, setIssueTitle] = useState("");
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const projects = useLiveQuery(
    () =>
      db.devProjects
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt && !row.archivedAt)),
    [],
  );
  const activeProjectId =
    projectId || searchParams.get("project") || projects?.[0]?.id || "";
  const issues = useLiveQuery(
    () =>
      activeProjectId
        ? db.devIssues
            .where("projectId")
            .equals(activeProjectId)
            .toArray()
            .then((rows) =>
              rows.filter((row) => !row.deletedAt && !row.archivedAt),
            )
        : [],
    [activeProjectId],
    [],
  );
  const sessions = useLiveQuery(
    () =>
      db.workSessions
        .toArray()
        .then((rows) =>
          rows.filter((row) => !row.deletedAt).sort((a, b) =>
            b.startedAt.localeCompare(a.startedAt),
          ),
        ),
    [],
    [],
  );
  const selectedIssue =
    issues?.find(
      (issue) =>
        issue.id === selectedIssueId || issue.id === searchParams.get("issue"),
    ) ??
    (selectedIssueSnapshot &&
    (selectedIssueSnapshot.id === selectedIssueId ||
      selectedIssueSnapshot.id === searchParams.get("issue"))
      ? selectedIssueSnapshot
      : null);
  const openIssue = (issue: DevIssue) => {
    setSelectedIssueId(issue.id);
    setSelectedIssueSnapshot(issue);
  };

  const createProject = async () => {
    if (!projectName.trim()) return;
    const project = await createDevProject({
      name: projectName,
      localPath: projectPath,
    });
    setProjectId(project.id);
    setProjectName("");
    setProjectPath("");
    setProjectModal(false);
    notify({ message: "开发项目已创建" });
  };

  const createIssue = async () => {
    if (!activeProjectId || !issueTitle.trim()) return;
    await createDevIssue(activeProjectId, { title: issueTitle });
    setIssueTitle("");
    setIssueModal(false);
    notify({ message: "开发事项已创建" });
  };

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || !devStatuses.some((status) => status.id === over.id)) return;
    await changeDevIssueStatus(String(active.id), over.id as DevIssueStatus);
  };

  return (
    <>
      <PageHeader
        eyebrow="BUILD"
        title="开发工作"
        description="围绕项目、问题和验证推进，并把实际投入的工时留下来。"
        actions={
          <div className="inline-actions">
            <select
              aria-label="选择开发项目"
              onChange={(event) => setProjectId(event.target.value)}
              value={activeProjectId}
            >
              {projects?.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            <button className="quiet-button" onClick={() => setProjectModal(true)}>
              新建项目
            </button>
            <button
              className="primary-button"
              disabled={!activeProjectId}
              onClick={() => setIssueModal(true)}
            >
              新建事项
            </button>
          </div>
        }
      />

      {!projects?.length ? (
        <EmptyState
          title="还没有开发项目"
          description="先建立项目，再记录需求、任务和 Bug。"
          action={
            <button className="primary-button" onClick={() => setProjectModal(true)}>
              创建开发项目
            </button>
          }
        />
      ) : (
        <>
          <div className="module-toolbar">
            <div className="segmented">
              {[
                ["board", "看板"],
                ["list", "列表"],
                ["log", "开发日志"],
              ].map(([id, label]) => (
                <button
                  className={view === id ? "active" : ""}
                  key={id}
                  onClick={() => setView(id as typeof view)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="inline-actions">
              <span className="muted">{issues?.length ?? 0} 个事项</span>
              {activeProjectId ? (
                <div className="inline-actions">
                  <button
                    className="quiet-button"
                    onClick={() =>
                      void archiveDevProject(activeProjectId).then(() => {
                        setProjectId("");
                        notify({ message: "项目已归档" });
                      })
                    }
                  >
                    归档当前项目
                  </button>
                  <DeleteAction
                    label="删除当前项目"
                    targetName="当前开发项目"
                    description="项目及其全部事项、工作时段都会移入回收站。"
                    onDelete={() => deleteDevProject(activeProjectId)}
                    onDeleted={() => setProjectId("")}
                  />
                </div>
              ) : null}
            </div>
          </div>

          {view === "board" ? (
            <DndContext onDragEnd={(event) => void handleDragEnd(event)}>
              <div className="dev-board">
                {devStatuses.map((status) => (
                  <IssueColumn
                    issues={(issues ?? []).filter((issue) => issue.status === status.id)}
                    key={status.id}
                    onOpen={openIssue}
                    status={status}
                  />
                ))}
              </div>
            </DndContext>
          ) : view === "list" ? (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>事项</th>
                    <th>类型</th>
                    <th>阶段</th>
                    <th>优先级</th>
                    <th>累计工时</th>
                  </tr>
                </thead>
                <tbody>
                  {issues?.map((issue) => (
                    <tr key={issue.id} onClick={() => openIssue(issue)}>
                      <td>{issue.title}</td>
                      <td>{issueKindLabel(issue.kind)}</td>
                      <td>
                        {devStatuses.find((status) => status.id === issue.status)?.label}
                      </td>
                      <td>{issuePriorityLabel(issue.priority)}</td>
                      <td>{formatDuration(issueTimerMs(issue))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="dev-log">
              {sessions?.map((session) => {
                const issue = issues?.find((candidate) => candidate.id === session.issueId);
                return (
                  <div key={session.id}>
                    <time>{new Date(session.startedAt).toLocaleString("zh-CN")}</time>
                    <strong>{issue?.title ?? "已归档事项"}</strong>
                    <span>{formatDuration(session.durationMs)}</span>
                  </div>
                );
              })}
              {!sessions?.length ? (
                <EmptyState
                  title="还没有开发日志"
                  description="在事项详情开始并暂停计时后会生成工作时段。"
                />
              ) : null}
            </div>
          )}
        </>
      )}

      <Modal open={projectModal} title="新建开发项目" onClose={() => setProjectModal(false)}>
        <div className="form-grid">
          <label className="field span-2">
            项目名称
            <input
              autoFocus
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
            />
          </label>
          <label className="field span-2">
            本地项目路径
            <input
              value={projectPath}
              onChange={(event) => setProjectPath(event.target.value)}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setProjectModal(false)}>
            取消
          </button>
          <button
            className="primary-button"
            disabled={!projectName.trim()}
            onClick={() => void createProject()}
          >
            创建
          </button>
        </div>
      </Modal>

      <Modal open={issueModal} title="新建开发事项" onClose={() => setIssueModal(false)}>
        <div className="form-grid">
          <label className="field span-2">
            事项标题
            <input
              autoFocus
              value={issueTitle}
              onChange={(event) => setIssueTitle(event.target.value)}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setIssueModal(false)}>
            取消
          </button>
          <button
            className="primary-button"
            disabled={!issueTitle.trim()}
            onClick={() => void createIssue()}
          >
            创建
          </button>
        </div>
      </Modal>

      {selectedIssue ? (
        <IssueEditor
          issue={selectedIssue}
          key={selectedIssue.id}
          onClose={() => {
            setSelectedIssueId(null);
            setSelectedIssueSnapshot(null);
            setSearchParams({}, { replace: true });
          }}
        />
      ) : null}
    </>
  );
}
