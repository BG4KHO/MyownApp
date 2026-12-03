import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { db } from "../../db/database";
import { monthKeyFromDate } from "../../domain/calendar";
import { dateKeyFromDate } from "../../domain/dates";
import {
  addWorkoutSet,
  completeFitnessSession,
  createBodyMetric,
  createExercise,
  createFitnessPlan,
  createFitnessSession,
  deleteBodyMetric,
  deleteExercise,
  deleteFitnessPlan,
  deleteFitnessSession,
  getPreviousExercisePerformance,
  updateFitnessSession,
} from "../../domain/fitness/service";
import type { Exercise, FitnessSession } from "../../domain/types";
import { Drawer } from "../../shared/components/Drawer";
import { DeleteAction } from "../../shared/components/DeleteAction";
import { EmptyState } from "../../shared/components/EmptyState";
import { Modal } from "../../shared/components/Modal";
import { PageHeader } from "../../shared/components/PageHeader";
import { useToast } from "../../shared/components/ToastProvider";
import { FitnessCalendar } from "./FitnessCalendar";

function SessionEditor({
  session,
  exercises,
  onClose,
}: {
  session: FitnessSession;
  exercises: Exercise[];
  onClose: () => void;
}) {
  const [exerciseId, setExerciseId] = useState("");
  const [reps, setReps] = useState("8");
  const [weight, setWeight] = useState("20");
  const [difficulty, setDifficulty] = useState("7");
  const { notify } = useToast();
  const activeExerciseId = exerciseId || exercises[0]?.id || "";
  const sets = useLiveQuery(
    () =>
      db.workoutSets
        .where("sessionId")
        .equals(session.id)
        .toArray()
        .then((rows) =>
          rows.filter((row) => !row.deletedAt).sort((a, b) => a.order - b.order),
        ),
    [session.id],
    [],
  );
  const exercise = exercises.find((item) => item.id === activeExerciseId);
  const previousSets = useLiveQuery(
    () =>
      exercise
        ? getPreviousExercisePerformance(exercise.name, session.id)
        : Promise.resolve(null),
    [exercise?.name, session.id],
    null,
  );

  const addSet = async () => {
    if (!exercise) return;
    await addWorkoutSet(session.id, exercise, {
      reps: Number(reps),
      weight: Number(weight),
      difficulty: Number(difficulty),
    });
    notify({ message: "动作组已记录" });
  };

  return (
    <Drawer open title={session.title} onClose={onClose}>
      <div className="timer-panel">
        <span>训练日期</span>
        <strong>{session.date}</strong>
        <small>{session.status === "completed" ? "已完成" : "进行中"}</small>
      </div>

      {previousSets?.length ? (
        <div className="previous-performance">
          <span>上次表现 · {exercise?.name}</span>
          <strong>
            {previousSets
              .map((set) => `${set.weight}kg × ${set.reps}`)
              .join(" / ")}
          </strong>
        </div>
      ) : null}

      <div className="set-entry">
        <label className="field span-2">
          动作
          <select
            value={activeExerciseId}
            onChange={(event) => setExerciseId(event.target.value)}
          >
            {exercises.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          次数
          <input type="number" min="1" value={reps} onChange={(event) => setReps(event.target.value)} />
        </label>
        <label className="field">
          重量 kg
          <input type="number" min="0" step="0.5" value={weight} onChange={(event) => setWeight(event.target.value)} />
        </label>
        <label className="field">
          难度 1-10
          <input type="number" min="1" max="10" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} />
        </label>
        <button className="primary-button set-button" disabled={!exercise} onClick={() => void addSet()}>
          添加一组
        </button>
      </div>

      <div className="set-list">
        <h3>本次动作</h3>
        {sets?.map((set) => (
          <div className="record-row static" key={set.id}>
            <span>{set.order}</span>
            <strong>{set.exerciseName}</strong>
            <span>{set.weight}kg × {set.reps} · 难度 {set.difficulty}</span>
          </div>
        ))}
        {!sets?.length ? <p className="muted">还没有记录动作组。</p> : null}
      </div>

      <div className="form-grid session-notes">
        <label className="field span-2">
          有氧
          <textarea
            defaultValue={session.cardio}
            onBlur={(event) =>
              void updateFitnessSession(session.id, { cardio: event.target.value })
            }
            rows={2}
          />
        </label>
        <label className="field span-2">
          拉伸与恢复
          <textarea
            defaultValue={session.stretch}
            onBlur={(event) =>
              void updateFitnessSession(session.id, { stretch: event.target.value })
            }
            rows={2}
          />
        </label>
        <label className="field span-2">
          伤痛备注
          <textarea
            defaultValue={session.painNotes}
            onBlur={(event) =>
              void updateFitnessSession(session.id, { painNotes: event.target.value })
            }
            rows={2}
          />
        </label>
      </div>

      {session.status !== "completed" ? (
        <button
          className="primary-button drawer-save"
          onClick={() =>
            void completeFitnessSession(session.id).then(() => {
              notify({ message: "训练已完成" });
              onClose();
            })
          }
        >
          完成训练
        </button>
      ) : null}
    </Drawer>
  );
}

export function FitnessPage() {
  const [tab, setTab] = useState<
    "calendar" | "week" | "plans" | "exercises" | "metrics"
  >("calendar");
  const [calendarMonth, setCalendarMonth] = useState(monthKeyFromDate());
  const [planModal, setPlanModal] = useState(false);
  const [exerciseModal, setExerciseModal] = useState(false);
  const [sessionModal, setSessionModal] = useState(false);
  const [metricModal, setMetricModal] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [planName, setPlanName] = useState("");
  const [planSchedule, setPlanSchedule] = useState("");
  const [exerciseName, setExerciseName] = useState("");
  const [exerciseType, setExerciseType] = useState<Exercise["type"]>("strength");
  const [exerciseBodyPart, setExerciseBodyPart] = useState("");
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionDate, setSessionDate] = useState(dateKeyFromDate(new Date()));
  const [sessionPlanId, setSessionPlanId] = useState("");
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [metricNotes, setMetricNotes] = useState("");
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const plans = useLiveQuery(
    () => db.fitnessPlans.toArray().then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const exercises = useLiveQuery(
    () => db.exercises.toArray().then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const sessions = useLiveQuery(
    () =>
      db.fitnessSessions
        .toArray()
        .then((rows) =>
          rows
            .filter((row) => !row.deletedAt)
            .sort((a, b) => b.date.localeCompare(a.date)),
        ),
    [],
    [],
  );
  const allSets = useLiveQuery(
    () =>
      db.workoutSets
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const metrics = useLiveQuery(
    () =>
      db.bodyMetrics
        .toArray()
        .then((rows) =>
          rows.filter((row) => !row.deletedAt).sort((a, b) => b.date.localeCompare(a.date)),
        ),
    [],
    [],
  );
  const selectedSession = sessions.find(
    (session) =>
      session.id === selectedSessionId || session.id === searchParams.get("session"),
  );

  const createPlan = async () => {
    if (!planName.trim()) return;
    await createFitnessPlan({ name: planName, schedule: planSchedule });
    setPlanName("");
    setPlanSchedule("");
    setPlanModal(false);
  };

  const createNewExercise = async () => {
    if (!exerciseName.trim()) return;
    await createExercise({
      name: exerciseName,
      type: exerciseType,
      bodyPart: exerciseBodyPart,
    });
    setExerciseName("");
    setExerciseBodyPart("");
    setExerciseModal(false);
  };

  const createSession = async () => {
    if (!sessionTitle.trim()) return;
    const session = await createFitnessSession({
      date: sessionDate,
      title: sessionTitle,
      planId: sessionPlanId || null,
    });
    setSessionTitle("");
    setSessionModal(false);
    setSelectedSessionId(session.id);
    notify({ message: "训练已开始" });
  };

  const saveMetric = async () => {
    await createBodyMetric({
      date: dateKeyFromDate(new Date()),
      weight: weight ? Number(weight) : null,
      waist: waist ? Number(waist) : null,
      notes: metricNotes,
    });
    setWeight("");
    setWaist("");
    setMetricNotes("");
    setMetricModal(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="TRAIN"
        title="健身计划"
        description="记录计划与实际动作表现，让下一次训练有明确参照。"
        actions={
          <button
            className="primary-button"
            disabled={!exercises.length}
            onClick={() => setSessionModal(true)}
          >
            开始训练
          </button>
        }
      />

      <div className="module-toolbar">
        <div className="segmented">
          {[
            ["calendar", "训练日历"],
            ["week", "本周训练"],
            ["plans", "训练计划"],
            ["exercises", "动作库"],
            ["metrics", "身体数据"],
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
        <button
          className="quiet-button"
          onClick={() => {
            if (tab === "plans") setPlanModal(true);
            else if (tab === "exercises") setExerciseModal(true);
            else if (tab === "metrics") setMetricModal(true);
            else setSessionModal(true);
          }}
          type="button"
        >
          {tab === "plans"
            ? "新建计划"
            : tab === "exercises"
              ? "新增动作"
              : tab === "metrics"
                ? "记录身体数据"
                : "开始训练"}
        </button>
      </div>

      {tab === "calendar" ? (
        <FitnessCalendar
          exercises={exercises}
          month={calendarMonth}
          onMonthChange={setCalendarMonth}
          onOpenSession={setSelectedSessionId}
          sessions={sessions}
          sets={allSets}
        />
      ) : tab === "week" ? (
        <div className="surface-panel">
          {sessions.length ? (
            sessions.map((session) => (
              <div className="record-row-shell" key={session.id}>
                <button
                  className="record-row"
                  onClick={() => setSelectedSessionId(session.id)}
                  type="button"
                >
                  <time>{session.date}</time>
                  <strong>{session.title}</strong>
                  <span>{session.status === "completed" ? "已完成" : "进行中"}</span>
                </button>
                <DeleteAction
                  compact
                  targetName={session.title}
                  onDelete={() => deleteFitnessSession(session.id)}
                />
              </div>
            ))
          ) : (
            <EmptyState
              title="本周还没有训练记录"
              description="建立动作库后开始一次训练，并记录实际动作组。"
              action={
                exercises.length ? (
                  <button className="primary-button" onClick={() => setSessionModal(true)}>
                    开始训练
                  </button>
                ) : (
                  <button className="primary-button" onClick={() => setExerciseModal(true)}>
                    先添加动作
                  </button>
                )
              }
            />
          )}
        </div>
      ) : tab === "plans" ? (
        <div className="card-grid">
          {plans.map((plan) => (
            <article className="content-tile" key={plan.id}>
              <span>训练计划</span>
              <strong>{plan.name}</strong>
              <p>{plan.schedule || "尚未填写每周安排"}</p>
              <div className="tile-actions">
                <DeleteAction
                  compact
                  targetName={plan.name}
                  onDelete={() => deleteFitnessPlan(plan.id)}
                />
              </div>
            </article>
          ))}
          {!plans.length ? (
            <EmptyState
              title="还没有训练计划"
              description="创建每周训练安排。"
              action={<button className="primary-button" onClick={() => setPlanModal(true)}>新建计划</button>}
            />
          ) : null}
        </div>
      ) : tab === "exercises" ? (
        <div className="card-grid">
          {exercises.map((exercise) => (
            <article className="content-tile" key={exercise.id}>
              <span>{exercise.bodyPart || exercise.type}</span>
              <strong>{exercise.name}</strong>
              <p>{exercise.notes || "暂无备注"}</p>
              <div className="tile-actions">
                <DeleteAction
                  compact
                  targetName={exercise.name}
                  onDelete={() => deleteExercise(exercise.id)}
                />
              </div>
            </article>
          ))}
          {!exercises.length ? (
            <EmptyState
              title="动作库是空的"
              description="先添加深蹲、卧推等常用动作。"
              action={<button className="primary-button" onClick={() => setExerciseModal(true)}>新增动作</button>}
            />
          ) : null}
        </div>
      ) : (
        <div className="surface-panel">
          {metrics.length ? (
            <div className="data-table-wrap borderless">
              <table className="data-table">
                <thead>
                  <tr><th>日期</th><th>体重</th><th>腰围</th><th>备注</th><th>操作</th></tr>
                </thead>
                <tbody>
                  {metrics.map((metric) => (
                    <tr key={metric.id}>
                      <td>{metric.date}</td>
                      <td>{metric.weight ?? "-"} kg</td>
                      <td>{metric.waist ?? "-"} cm</td>
                      <td>{metric.notes}</td>
                      <td>
                        <DeleteAction
                          compact
                          targetName={`${metric.date} 身体数据`}
                          onDelete={() => deleteBodyMetric(metric.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="还没有身体数据" description="记录体重和围度，观察长期变化。" />
          )}
        </div>
      )}

      <Modal open={planModal} title="新建训练计划" onClose={() => setPlanModal(false)}>
        <div className="form-grid">
          <label className="field span-2">计划名称<input autoFocus value={planName} onChange={(event) => setPlanName(event.target.value)} /></label>
          <label className="field span-2">每周安排<textarea rows={3} value={planSchedule} onChange={(event) => setPlanSchedule(event.target.value)} /></label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setPlanModal(false)}>取消</button>
          <button className="primary-button" disabled={!planName.trim()} onClick={() => void createPlan()}>创建</button>
        </div>
      </Modal>

      <Modal open={exerciseModal} title="新增动作" onClose={() => setExerciseModal(false)}>
        <div className="form-grid">
          <label className="field span-2">动作名称<input autoFocus value={exerciseName} onChange={(event) => setExerciseName(event.target.value)} /></label>
          <label className="field">类型<select value={exerciseType} onChange={(event) => setExerciseType(event.target.value as Exercise["type"])}><option value="strength">力量</option><option value="cardio">有氧</option><option value="stretch">拉伸</option></select></label>
          <label className="field">
            训练部位
            <input
              placeholder="例如：胸、背、腿、核心"
              value={exerciseBodyPart}
              onChange={(event) => setExerciseBodyPart(event.target.value)}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setExerciseModal(false)}>取消</button>
          <button className="primary-button" disabled={!exerciseName.trim()} onClick={() => void createNewExercise()}>创建</button>
        </div>
      </Modal>

      <Modal open={sessionModal} title="开始训练" onClose={() => setSessionModal(false)}>
        <div className="form-grid">
          <label className="field span-2">训练名称<input autoFocus value={sessionTitle} onChange={(event) => setSessionTitle(event.target.value)} /></label>
          <label className="field">日期<input type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} /></label>
          <label className="field">关联计划<select value={sessionPlanId} onChange={(event) => setSessionPlanId(event.target.value)}>{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}<option value="">不关联</option></select></label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setSessionModal(false)}>取消</button>
          <button className="primary-button" disabled={!sessionTitle.trim()} onClick={() => void createSession()}>开始</button>
        </div>
      </Modal>

      <Modal open={metricModal} title="记录身体数据" onClose={() => setMetricModal(false)}>
        <div className="form-grid">
          <label className="field">体重 kg<input type="number" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} /></label>
          <label className="field">腰围 cm<input type="number" step="0.1" value={waist} onChange={(event) => setWaist(event.target.value)} /></label>
          <label className="field span-2">备注<textarea rows={3} value={metricNotes} onChange={(event) => setMetricNotes(event.target.value)} /></label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setMetricModal(false)}>取消</button>
          <button className="primary-button" onClick={() => void saveMetric()}>保存</button>
        </div>
      </Modal>

      {selectedSession ? (
        <SessionEditor
          exercises={exercises}
          key={selectedSession.id}
          onClose={() => {
            setSelectedSessionId(null);
            setSearchParams({}, { replace: true });
          }}
          session={selectedSession}
        />
      ) : null}
    </>
  );
}
