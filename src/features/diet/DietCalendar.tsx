import {
  buildMonthGrid,
  monthKeyFromDate,
  monthLabel,
  shiftMonth,
  weekdayLabels,
} from "../../domain/calendar";
import {
  todayKey,
  type MealEntry,
  type MealType,
  type WaterLog,
} from "../../domain/types";

const mealLabels: Record<MealType, string> = {
  breakfast: "早",
  lunch: "午",
  dinner: "晚",
  snack: "加",
};
const calendarMealTypes: MealType[] = ["breakfast", "lunch", "dinner"];

export function DietCalendar({
  month,
  meals,
  waters,
  onMonthChange,
}: {
  month: string;
  meals: MealEntry[];
  waters: WaterLog[];
  onMonthChange: (month: string) => void;
}) {
  const cells = buildMonthGrid(month);
  const today = todayKey();
  return (
    <section className="month-calendar">
      <header className="calendar-toolbar">
        <div>
          <span className="eyebrow">MEAL CALENDAR</span>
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
          const dayMeals = cell.date
            ? meals.filter((meal) => meal.date === cell.date)
            : [];
          const water = cell.date
            ? waters
                .filter((log) => log.date === cell.date)
                .reduce((sum, log) => sum + log.amountMl, 0)
            : 0;
          return (
            <div
              className={`calendar-cell${cell.date === today ? " today" : ""}${
                cell.date ? "" : " empty"
              }`}
              key={`${cell.date ?? "empty"}-${index}`}
            >
              {cell.day ? <span className="calendar-day">{cell.day}</span> : null}
              {dayMeals.length
                ? calendarMealTypes.map((mealType) => {
                    const entries = dayMeals.filter(
                      (meal) => meal.mealType === mealType,
                    );
                    return (
                      <div
                        aria-label={`${cell.date ?? ""} ${mealLabels[mealType]}餐`}
                        className={`calendar-meal${entries.length ? "" : " empty"}`}
                        key={mealType}
                      >
                        <b>{mealLabels[mealType]}</b>
                        <span>{entries.map((meal) => meal.title).join(" / ")}</span>
                      </div>
                    );
                  })
                : null}
              {water ? <small className="calendar-water">饮水 {water} ml</small> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
