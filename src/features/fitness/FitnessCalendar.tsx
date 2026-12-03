import {
  buildMonthGrid,
  monthKeyFromDate,
  monthLabel,
  shiftMonth,
  weekdayLabels,
} from "../../domain/calendar";
import { summarizeSessionExercises } from "../../domain/fitness/summary";
import {
  todayKey,
  type Exercise,
  type FitnessSession,
  type WorkoutSet,
} from "../../domain/types";

export function FitnessCalendar({
  month,
  sessions,
  sets,
  exercises,
  onMonthChange,
  onOpenSession,
}: {
  month: string;
  sessions: FitnessSession[];
  sets: WorkoutSet[];
  exercises: Exercise[];
  onMonthChange: (month: string) => void;
  onOpenSession: (id: string) => void;
}) {
  const cells = buildMonthGrid(month);
  const today = todayKey();
  return (
    <section className="month-calendar">
      <header className="calendar-toolbar">
        <div>
          <span className="eyebrow">TRAINING CALENDAR</span>
          <h2>{monthLabel(month)}</h2>
        </div>
        <div className="inline-actions">
          <button
            aria-label="上一个月"
            className="quiet-button"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
          >
            ←
          </button>
          <button
            className="quiet-button"
            onClick={() => onMonthChange(monthKeyFromDate())}
          >
            本月
          </button>
          <button
            aria-label="下一个月"
            className="quiet-button"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
          >
            →
          </button>
        </div>
      </header>
      <div className="calendar-weekdays">
        {weekdayLabels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="calendar-grid">
        {cells.map((cell, index) => {
          const daySessions = cell.date
            ? sessions.filter((session) => session.date === cell.date)
            : [];
          return (
            <div
              className={`calendar-cell${cell.date === today ? " today" : ""}${
                cell.date ? "" : " empty"
              }`}
              key={`${cell.date ?? "empty"}-${index}`}
            >
              {cell.day ? <span className="calendar-day">{cell.day}</span> : null}
              {daySessions.map((session) => {
                const summaries = summarizeSessionExercises(
                  session.id,
                  sets,
                  exercises,
                );
                return (
                  <button
                    className="calendar-session"
                    key={session.id}
                    onClick={() => onOpenSession(session.id)}
                    type="button"
                  >
                    <strong>{session.title}</strong>
                    {summaries.length ? (
                      summaries.map((summary) => (
                        <small key={summary.exerciseId}>
                          <b>{summary.bodyPart}</b>
                          {" · "}
                          {summary.exerciseName} {summary.repsLabel} ×{" "}
                          {summary.setCount} 组
                        </small>
                      ))
                    ) : (
                      <small>尚无动作记录</small>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
