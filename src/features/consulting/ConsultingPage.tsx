import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { db } from "../../db/database";
import {
  addFollowUpToToday,
  completeConsultingFollowUp,
  createConsultingClient,
  createConsultingDeliverable,
  createConsultingEngagement,
  createConsultingFollowUp,
  createConsultingMeeting,
  createConsultingTimeEntry,
  deleteConsultingClient,
  deleteConsultingDeliverable,
  deleteConsultingEngagement,
  deleteConsultingFollowUp,
  deleteConsultingMeeting,
  deleteConsultingTimeEntry,
  updateConsultingDeliverable,
  updateConsultingClient,
  updateConsultingEngagement,
  updateConsultingMeeting,
} from "../../domain/consulting/service";
import { dateKeyFromDate } from "../../domain/dates";
import type {
  ConsultingClient,
  ConsultingEngagement,
  ConsultingMeeting,
} from "../../domain/types";
import { useAutoSave } from "../../shared/hooks/useAutoSave";
import { Drawer } from "../../shared/components/Drawer";
import { DeleteAction } from "../../shared/components/DeleteAction";
import { EmptyState } from "../../shared/components/EmptyState";
import { Modal } from "../../shared/components/Modal";
import { PageHeader } from "../../shared/components/PageHeader";
import { SaveStatus } from "../../shared/components/SaveStatus";
import { useToast } from "../../shared/components/ToastProvider";

const engagementStageLabels: Record<ConsultingEngagement["stage"], string> = {
  discovery: "沟通中",
  active: "进行中",
  delivery: "交付中",
  completed: "已完成",
};

function MeetingEditor({
  meeting,
  onClose,
}: {
  meeting: ConsultingMeeting;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(meeting);
  const autoSave = useAutoSave({
    value: draft,
    onSave: async (value) => {
      await updateConsultingMeeting(value.id, value);
    },
  });
  const closeDrawer = () => {
    void autoSave.flush().finally(onClose);
  };
  return (
    <Drawer open title={meeting.title} onClose={closeDrawer}>
      <div className="drawer-toolbar">
        <SaveStatus state={autoSave.state} />
        <div className="inline-actions">
          <button
            className="primary-button"
            onClick={() => void autoSave.flush()}
            type="button"
          >
            保存
          </button>
          <DeleteAction
            targetName={meeting.title}
            onDelete={() => deleteConsultingMeeting(meeting.id)}
            onDeleted={onClose}
          />
        </div>
      </div>
      <div className="form-grid">
        <label className="field span-2">
          会议主题
          <input
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
          />
        </label>
        <label className="field">
          会议日期
          <input
            type="date"
            value={draft.meetingDate}
            onChange={(event) =>
              setDraft({ ...draft, meetingDate: event.target.value })
            }
          />
        </label>
        <label className="field">
          参与人
          <input
            value={draft.participants}
            onChange={(event) =>
              setDraft({ ...draft, participants: event.target.value })
            }
          />
        </label>
        <label className="field span-2">
          会议纪要
          <textarea
            rows={10}
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
          />
        </label>
        <label className="field span-2">
          决策
          <textarea
            rows={5}
            value={draft.decisions}
            onChange={(event) =>
              setDraft({ ...draft, decisions: event.target.value })
            }
          />
        </label>
      </div>
    </Drawer>
  );
}

export function ConsultingPage() {
  const [searchParams] = useSearchParams();
  const followUpId = searchParams.get("followup");
  const [clientId, setClientId] = useState("");
  const [engagementId, setEngagementId] = useState("");
  const [tab, setTab] = useState<"overview" | "meetings" | "deliverables" | "followups" | "time">(
    followUpId ? "followups" : "overview",
  );
  const [clientModal, setClientModal] = useState(false);
  const [engagementModal, setEngagementModal] = useState(false);
  const [meetingModal, setMeetingModal] = useState(false);
  const [followUpModal, setFollowUpModal] = useState(false);
  const [deliverableModal, setDeliverableModal] = useState(false);
  const [timeModal, setTimeModal] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<ConsultingMeeting | null>(null);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [editingEngagementId, setEditingEngagementId] = useState<string | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [clientNotes, setClientNotes] = useState("");
  const [engagementName, setEngagementName] = useState("");
  const [engagementStage, setEngagementStage] =
    useState<ConsultingEngagement["stage"]>("active");
  const [engagementPayment, setEngagementPayment] =
    useState<ConsultingEngagement["paymentStatus"]>("pending");
  const [engagementNextAction, setEngagementNextAction] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingNotes, setMeetingNotes] = useState("");
  const [followUpTitle, setFollowUpTitle] = useState("");
  const [followUpDue, setFollowUpDue] = useState("");
  const [deliverableTitle, setDeliverableTitle] = useState("");
  const [deliverableDue, setDeliverableDue] = useState("");
  const [timeMinutes, setTimeMinutes] = useState("60");
  const [timeNote, setTimeNote] = useState("");
  const { notify } = useToast();

  const clients = useLiveQuery(
    () =>
      db.consultingClients
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt && !row.archivedAt)),
    [],
  );
  const linkedContext = useLiveQuery(
    async () => {
      const linkedFollowUpId = searchParams.get("followup");
      if (linkedFollowUpId) {
        const followUp = await db.consultingFollowUps.get(linkedFollowUpId);
        if (!followUp) return null;
        const linkedEngagement = await db.consultingEngagements.get(
          followUp.engagementId,
        );
        return linkedEngagement
          ? { followUp, engagement: linkedEngagement }
          : null;
      }
      const linkedEngagementId = searchParams.get("engagement");
      if (linkedEngagementId) {
        const linkedEngagement = await db.consultingEngagements.get(
          linkedEngagementId,
        );
        return linkedEngagement ? { engagement: linkedEngagement } : null;
      }
      return null;
    },
    [searchParams],
    null,
  );
  const activeClientId =
    clientId ||
    linkedContext?.engagement.clientId ||
    searchParams.get("client") ||
    clients?.[0]?.id ||
    "";
  const engagements = useLiveQuery(
    () =>
      activeClientId
        ? db.consultingEngagements
            .where("clientId")
            .equals(activeClientId)
            .toArray()
            .then((rows) => rows.filter((row) => !row.deletedAt && !row.archivedAt))
        : [],
    [activeClientId],
    [],
  );
  const activeEngagementId =
    engagementId ||
    linkedContext?.engagement.id ||
    searchParams.get("engagement") ||
    engagements?.[0]?.id ||
    "";
  const engagement = useLiveQuery(
    () =>
      activeEngagementId
        ? db.consultingEngagements.get(activeEngagementId).then((row) => row ?? null)
        : null,
    [activeEngagementId],
    null,
  );
  const meetings = useLiveQuery(
    () =>
      activeEngagementId
        ? db.consultingMeetings
            .where("engagementId")
            .equals(activeEngagementId)
            .toArray()
            .then((rows) =>
              rows.filter((row) => !row.deletedAt).sort((a, b) =>
                b.meetingDate.localeCompare(a.meetingDate),
              ),
            )
        : [],
    [activeEngagementId],
    [],
  );
  const deliverables = useLiveQuery(
    () =>
      activeEngagementId
        ? db.consultingDeliverables
            .where("engagementId")
            .equals(activeEngagementId)
            .toArray()
            .then((rows) => rows.filter((row) => !row.deletedAt))
        : [],
    [activeEngagementId],
    [],
  );
  const followUps = useLiveQuery(
    () =>
      activeEngagementId
        ? db.consultingFollowUps
            .where("engagementId")
            .equals(activeEngagementId)
            .toArray()
            .then((rows) =>
              rows.filter((row) => !row.deletedAt).sort((a, b) =>
                String(a.dueDate).localeCompare(String(b.dueDate)),
              ),
            )
        : [],
    [activeEngagementId],
    [],
  );
  const timeEntries = useLiveQuery(
    () =>
      activeEngagementId
        ? db.consultingTimeEntries
            .where("engagementId")
            .equals(activeEngagementId)
            .toArray()
            .then((rows) => rows.filter((row) => !row.deletedAt))
        : [],
    [activeEngagementId],
    [],
  );

  const createClient = async () => {
    if (!clientName.trim()) return;
    const client = editingClientId
      ? await updateConsultingClient(editingClientId, {
          name: clientName,
          contact: clientContact,
          notes: clientNotes,
        })
      : await createConsultingClient({
          name: clientName,
          contact: clientContact,
          notes: clientNotes,
        });
    if (!editingClientId) {
      setClientId(client.id);
      setEngagementId("");
    }
    setClientModal(false);
    setEditingClientId(null);
    setClientName("");
    setClientContact("");
    setClientNotes("");
    notify({ message: editingClientId ? "客户已更新" : "客户已创建" });
  };

  const createEngagement = async () => {
    if (!activeClientId || !engagementName.trim()) return;
    if (editingEngagementId) {
      await updateConsultingEngagement(editingEngagementId, {
        name: engagementName,
        stage: engagementStage,
        paymentStatus: engagementPayment,
        nextAction: engagementNextAction,
      });
    } else {
      const created = await createConsultingEngagement(activeClientId, {
        name: engagementName,
        stage: engagementStage,
        paymentStatus: engagementPayment,
        nextAction: engagementNextAction,
        startDate: dateKeyFromDate(new Date()),
      });
      setEngagementId(created.id);
    }
    setEngagementModal(false);
    setEditingEngagementId(null);
    setEngagementName("");
    setEngagementStage("active");
    setEngagementPayment("pending");
    setEngagementNextAction("");
    notify({
      message: editingEngagementId ? "咨询项目已更新" : "咨询项目已创建",
    });
  };

  const openClientCreate = () => {
    setEditingClientId(null);
    setClientName("");
    setClientContact("");
    setClientNotes("");
    setClientModal(true);
  };

  const openClientEdit = (client: ConsultingClient) => {
    setEditingClientId(client.id);
    setClientName(client.name);
    setClientContact(client.contact);
    setClientNotes(client.notes);
    setClientModal(true);
  };

  const openEngagementCreate = () => {
    setEditingEngagementId(null);
    setEngagementName("");
    setEngagementStage("active");
    setEngagementPayment("pending");
    setEngagementNextAction("");
    setEngagementModal(true);
  };

  const openEngagementEdit = (item: ConsultingEngagement) => {
    setEditingEngagementId(item.id);
    setEngagementName(item.name);
    setEngagementStage(item.stage);
    setEngagementPayment(item.paymentStatus);
    setEngagementNextAction(item.nextAction);
    setEngagementModal(true);
  };

  const createMeeting = async () => {
    if (!activeEngagementId || !meetingTitle.trim()) return;
    await createConsultingMeeting(activeEngagementId, {
      title: meetingTitle,
      meetingDate: dateKeyFromDate(new Date()),
      notes: meetingNotes,
    });
    setMeetingTitle("");
    setMeetingNotes("");
    setMeetingModal(false);
    notify({ message: "会议记录已创建" });
  };

  const updateEngagementField = async (changes: Partial<ConsultingEngagement>) => {
    if (!engagement) return;
    await updateConsultingEngagement(engagement.id, changes);
  };

  return (
    <>
      <PageHeader
        eyebrow="CONSULT"
        title="咨询工作"
        description="把客户沟通、决策、交付和下一步行动连成一条持续的线索。"
        actions={
          <div className="inline-actions consulting-header-actions">
            <button className="quiet-button" onClick={openClientCreate}>
              新建客户
            </button>
            <button
              className="primary-button"
              disabled={!activeClientId}
              onClick={openEngagementCreate}
            >
              新建咨询项目
            </button>
          </div>
        }
      />

      {!clients?.length ? (
        <EmptyState
          title="还没有客户"
          description="建立客户和咨询项目后，从这里管理会议、交付和跟进。"
          action={
            <button className="primary-button" onClick={openClientCreate}>
              创建第一个客户
            </button>
          }
        />
      ) : (
        <div className="consulting-layout">
          <aside className="client-list">
            <header>客户</header>
            {clients.map((client) => (
              <div className="client-row" key={client.id}>
                <button
                  className={`client-select${client.id === activeClientId ? " active" : ""}`}
                  onClick={() => {
                    setClientId(client.id);
                    setEngagementId("");
                  }}
                  type="button"
                >
                  <strong>{client.name}</strong>
                  <small>{client.contact || "未填写联系方式"}</small>
                </button>
                <button
                  aria-label={`修改客户${client.name}`}
                  className="icon-button row-icon-button"
                  onClick={() => openClientEdit(client)}
                  type="button"
                >
                  ✎
                </button>
                <DeleteAction
                  compact
                  description="该客户及其全部咨询项目、会议、交付、跟进、工时和关联今日事项都会移入回收站。"
                  targetName={client.name}
                  onDelete={() => deleteConsultingClient(client.id)}
                  onDeleted={() => {
                    if (client.id === activeClientId) {
                      setClientId("");
                      setEngagementId("");
                    }
                  }}
                />
              </div>
            ))}
          </aside>

          <section className="consulting-workspace">
            {!engagements?.length ? (
              <EmptyState
                title="该客户还没有咨询项目"
                description="建立项目后即可记录会议、交付和工时。"
                action={
                  <button
                    className="primary-button"
                    onClick={openEngagementCreate}
                  >
                    新建咨询项目
                  </button>
                }
              />
            ) : (
              <>
                <div className="engagement-bar">
                  <div className="engagement-grid" aria-label="咨询项目列表">
                    {engagements.map((item) => (
                      <div
                        className={`engagement-card${
                          item.id === activeEngagementId ? " active" : ""
                        }`}
                        key={item.id}
                      >
                        <button
                          aria-pressed={item.id === activeEngagementId}
                          className="engagement-select"
                          onClick={() => setEngagementId(item.id)}
                          type="button"
                        >
                          <strong>{item.name}</strong>
                          <span>{engagementStageLabels[item.stage]}</span>
                          <small>
                            {item.nextAction || "尚未填写下一步行动"}
                          </small>
                        </button>
                        <div className="engagement-card-actions">
                          <button
                            aria-label={`修改咨询项目${item.name}`}
                            className="icon-button row-icon-button"
                            onClick={() => openEngagementEdit(item)}
                            type="button"
                          >
                            ✎
                          </button>
                          <DeleteAction
                            compact
                            description="该项目及其会议、交付、跟进、工时和关联今日事项都会移入回收站。"
                            targetName={item.name}
                            onDelete={() =>
                              deleteConsultingEngagement(item.id)
                            }
                            onDeleted={() => {
                              if (item.id === activeEngagementId) {
                                setEngagementId("");
                              }
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <span className={`payment-status ${engagement?.paymentStatus}`}>
                    {engagement?.paymentStatus === "paid"
                      ? "已收款"
                      : engagement?.paymentStatus === "partial"
                        ? "部分收款"
                        : "待收款"}
                  </span>
                </div>
                <div className="tabs">
                  {[
                    ["overview", "概览"],
                    ["meetings", "会议"],
                    ["deliverables", "交付物"],
                    ["followups", "跟进"],
                    ["time", "工时"],
                  ].map(([id, label]) => (
                    <button
                      className={tab === id ? "active" : ""}
                      key={id}
                      onClick={() => setTab(id as typeof tab)}
                      type="button"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {tab === "overview" ? (
                  <div className="surface-panel form-grid">
                    <label className="field">
                      项目阶段
                      <select
                        value={engagement?.stage}
                        onChange={(event) =>
                          void updateEngagementField({
                            stage: event.target.value as ConsultingEngagement["stage"],
                          })
                        }
                      >
                        <option value="discovery">沟通中</option>
                        <option value="active">进行中</option>
                        <option value="delivery">交付中</option>
                        <option value="completed">已完成</option>
                      </select>
                    </label>
                    <label className="field">
                      收款状态
                      <select
                        value={engagement?.paymentStatus}
                        onChange={(event) =>
                          void updateEngagementField({
                            paymentStatus: event.target
                              .value as ConsultingEngagement["paymentStatus"],
                          })
                        }
                      >
                        <option value="pending">待收款</option>
                        <option value="partial">部分收款</option>
                        <option value="paid">已收款</option>
                      </select>
                    </label>
                    <label className="field span-2">
                      下一步行动
                      <textarea
                        defaultValue={engagement?.nextAction ?? ""}
                        onBlur={(event) =>
                          void updateEngagementField({
                            nextAction: event.target.value,
                          })
                        }
                        rows={4}
                      />
                    </label>
                  </div>
                ) : tab === "meetings" ? (
                  <div className="surface-panel">
                    <div className="panel-heading">
                      <h3>会议记录</h3>
                      <button className="quiet-button" onClick={() => setMeetingModal(true)}>
                        新建会议
                      </button>
                    </div>
                    {meetings?.map((meeting) => (
                      <button
                        className="record-row"
                        key={meeting.id}
                        onClick={() => setSelectedMeeting(meeting)}
                        type="button"
                      >
                        <time>{meeting.meetingDate}</time>
                        <strong>{meeting.title}</strong>
                        <span>{meeting.participants || "未填写参与人"}</span>
                      </button>
                    ))}
                    {!meetings?.length ? (
                      <p className="muted panel-empty">还没有会议记录。</p>
                    ) : null}
                  </div>
                ) : tab === "deliverables" ? (
                  <div className="surface-panel">
                    <div className="panel-heading">
                      <h3>交付物</h3>
                      <button
                        className="quiet-button"
                        onClick={() => setDeliverableModal(true)}
                      >
                        新建交付物
                      </button>
                    </div>
                    {deliverables?.map((deliverable) => (
                      <div className="record-row static actions" key={deliverable.id}>
                        <time>{deliverable.dueDate ?? "无截止日"}</time>
                        <strong>{deliverable.title}</strong>
                        <select
                          aria-label={`更新交付物状态：${deliverable.title}`}
                          className="mini-select"
                          onChange={(event) =>
                            void updateConsultingDeliverable(deliverable.id, {
                              status: event.target
                                .value as typeof deliverable.status,
                            })
                          }
                          value={deliverable.status}
                        >
                          <option value="planned">计划中</option>
                          <option value="in_progress">进行中</option>
                          <option value="delivered">已交付</option>
                        </select>
                        <DeleteAction
                          compact
                          targetName={deliverable.title}
                          onDelete={() => deleteConsultingDeliverable(deliverable.id)}
                        />
                      </div>
                    ))}
                  </div>
                ) : tab === "followups" ? (
                  <div className="surface-panel">
                    <div className="panel-heading">
                      <h3>跟进事项</h3>
                      <button className="quiet-button" onClick={() => setFollowUpModal(true)}>
                        新建跟进
                      </button>
                    </div>
                    {followUps?.map((followUp) => (
                      <div className="followup-row with-action" key={followUp.id}>
                        <button
                          className="check-button"
                          onClick={() =>
                            void completeConsultingFollowUp(
                              followUp.id,
                              !followUp.completedAt,
                            )
                          }
                          type="button"
                        >
                          {followUp.completedAt ? "✓" : ""}
                        </button>
                        <div>
                          <strong>{followUp.title}</strong>
                          <small>{followUp.dueDate ?? "未设置截止日"}</small>
                        </div>
                        <button
                          className="quiet-button"
                          onClick={() =>
                            void addFollowUpToToday(
                              followUp.id,
                              dateKeyFromDate(new Date()),
                            ).then(() =>
                              notify({ message: "已加入今日计划" }),
                            )
                          }
                          type="button"
                        >
                          加入今日
                        </button>
                        <DeleteAction
                          compact
                          targetName={followUp.title}
                          onDelete={() => deleteConsultingFollowUp(followUp.id)}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="surface-panel">
                    <div className="panel-heading">
                      <h3>咨询工时</h3>
                      <button className="quiet-button" onClick={() => setTimeModal(true)}>
                        记录工时
                      </button>
                    </div>
                    <div className="metric-line">
                      <strong>
                        {Math.round(
                          (timeEntries?.reduce((sum, entry) => sum + entry.minutes, 0) ??
                            0) / 6,
                        ) / 10}{" "}
                        小时
                      </strong>
                      <span>累计咨询投入</span>
                    </div>
                    {timeEntries?.map((entry) => (
                      <div className="record-row static actions" key={entry.id}>
                        <time>{entry.date}</time>
                        <strong>{entry.note || "咨询工作"}</strong>
                        <span>{entry.minutes} 分钟</span>
                        <DeleteAction
                          compact
                          targetName={`${entry.date} 咨询工时`}
                          onDelete={() => deleteConsultingTimeEntry(entry.id)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      <Modal
        open={clientModal}
        title={editingClientId ? "修改客户" : "新建客户"}
        onClose={() => setClientModal(false)}
      >
        <div className="form-grid">
          <label className="field span-2">
            客户名称
            <input autoFocus value={clientName} onChange={(event) => setClientName(event.target.value)} />
          </label>
          <label className="field span-2">
            联系方式
            <input value={clientContact} onChange={(event) => setClientContact(event.target.value)} />
          </label>
          <label className="field span-2">
            客户备注
            <textarea
              rows={4}
              value={clientNotes}
              onChange={(event) => setClientNotes(event.target.value)}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setClientModal(false)}>取消</button>
          <button className="primary-button" disabled={!clientName.trim()} onClick={() => void createClient()}>
            {editingClientId ? "保存修改" : "创建"}
          </button>
        </div>
      </Modal>

      <Modal
        open={engagementModal}
        title={editingEngagementId ? "修改咨询项目" : "新建咨询项目"}
        onClose={() => setEngagementModal(false)}
      >
        <div className="form-grid">
          <label className="field span-2">
            项目名称
            <input autoFocus value={engagementName} onChange={(event) => setEngagementName(event.target.value)} />
          </label>
          <label className="field">
            项目阶段
            <select
              value={engagementStage}
              onChange={(event) =>
                setEngagementStage(
                  event.target.value as ConsultingEngagement["stage"],
                )
              }
            >
              <option value="discovery">沟通中</option>
              <option value="active">进行中</option>
              <option value="delivery">交付中</option>
              <option value="completed">已完成</option>
            </select>
          </label>
          <label className="field">
            收款状态
            <select
              value={engagementPayment}
              onChange={(event) =>
                setEngagementPayment(
                  event.target.value as ConsultingEngagement["paymentStatus"],
                )
              }
            >
              <option value="pending">待收款</option>
              <option value="partial">部分收款</option>
              <option value="paid">已收款</option>
            </select>
          </label>
          <label className="field span-2">
            下一步行动
            <textarea
              rows={3}
              value={engagementNextAction}
              onChange={(event) => setEngagementNextAction(event.target.value)}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setEngagementModal(false)}>取消</button>
          <button className="primary-button" disabled={!engagementName.trim()} onClick={() => void createEngagement()}>
            {editingEngagementId ? "保存修改" : "创建"}
          </button>
        </div>
      </Modal>

      <Modal open={meetingModal} title="新建会议" onClose={() => setMeetingModal(false)}>
        <div className="form-grid">
          <label className="field span-2">
            会议主题
            <input autoFocus value={meetingTitle} onChange={(event) => setMeetingTitle(event.target.value)} />
          </label>
          <label className="field span-2">
            会议纪要
            <textarea rows={6} value={meetingNotes} onChange={(event) => setMeetingNotes(event.target.value)} />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setMeetingModal(false)}>取消</button>
          <button className="primary-button" disabled={!meetingTitle.trim()} onClick={() => void createMeeting()}>创建</button>
        </div>
      </Modal>

      <Modal open={followUpModal} title="新建跟进" onClose={() => setFollowUpModal(false)}>
        <div className="form-grid">
          <label className="field span-2">
            跟进内容
            <input autoFocus value={followUpTitle} onChange={(event) => setFollowUpTitle(event.target.value)} />
          </label>
          <label className="field">
            截止日期
            <input type="date" value={followUpDue} onChange={(event) => setFollowUpDue(event.target.value)} />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setFollowUpModal(false)}>取消</button>
          <button
            className="primary-button"
            disabled={!followUpTitle.trim()}
            onClick={() =>
              void createConsultingFollowUp(activeEngagementId, {
                title: followUpTitle,
                dueDate: followUpDue || null,
              }).then(() => {
                setFollowUpTitle("");
                setFollowUpDue("");
                setFollowUpModal(false);
              })
            }
          >
            创建
          </button>
        </div>
      </Modal>

      <Modal open={deliverableModal} title="新建交付物" onClose={() => setDeliverableModal(false)}>
        <div className="form-grid">
          <label className="field span-2">
            交付物名称
            <input autoFocus value={deliverableTitle} onChange={(event) => setDeliverableTitle(event.target.value)} />
          </label>
          <label className="field">
            截止日期
            <input type="date" value={deliverableDue} onChange={(event) => setDeliverableDue(event.target.value)} />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setDeliverableModal(false)}>取消</button>
          <button
            className="primary-button"
            disabled={!deliverableTitle.trim()}
            onClick={() =>
              void createConsultingDeliverable(
                activeEngagementId,
                deliverableTitle,
                deliverableDue || null,
              ).then(() => {
                setDeliverableTitle("");
                setDeliverableDue("");
                setDeliverableModal(false);
              })
            }
          >
            创建
          </button>
        </div>
      </Modal>

      <Modal open={timeModal} title="记录咨询工时" onClose={() => setTimeModal(false)}>
        <div className="form-grid">
          <label className="field">
            分钟
            <input type="number" min="1" value={timeMinutes} onChange={(event) => setTimeMinutes(event.target.value)} />
          </label>
          <label className="field">
            日期
            <input disabled value={dateKeyFromDate(new Date())} />
          </label>
          <label className="field span-2">
            工作说明
            <input value={timeNote} onChange={(event) => setTimeNote(event.target.value)} />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setTimeModal(false)}>取消</button>
          <button
            className="primary-button"
            onClick={() =>
              void createConsultingTimeEntry(activeEngagementId, {
                date: dateKeyFromDate(new Date()),
                minutes: Number(timeMinutes),
                note: timeNote,
              }).then(() => {
                setTimeNote("");
                setTimeModal(false);
              })
            }
          >
            保存
          </button>
        </div>
      </Modal>

      {selectedMeeting ? (
        <MeetingEditor
          key={selectedMeeting.id}
          meeting={selectedMeeting}
          onClose={() => setSelectedMeeting(null)}
        />
      ) : null}
    </>
  );
}
