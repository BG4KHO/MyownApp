import { describe, expect, it } from "vitest";
import {
  buildMonthGrid,
  shiftMonth,
  weekdayLabels,
} from "../../src/domain/calendar";
import { summarizeSessionExercises } from "../../src/domain/fitness/summary";
import { baseRecord, type Exercise, type WorkoutSet } from "../../src/domain/types";

describe("month calendar", () => {
  it("builds a Monday-first grid for December 2026", () => {
    const cells = buildMonthGrid("2026-12");
    expect(weekdayLabels).toHaveLength(7);
    expect(cells.slice(0, 2)).toEqual([
      { date: null, day: null },
      { date: "2026-12-01", day: 1 },
    ]);
    expect(cells).toHaveLength(35);
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("fitness calendar summaries", () => {
  it("groups repetitions and sets by body part and exercise", () => {
    const exercise: Exercise = {
      ...baseRecord(),
      name: "卧推",
      type: "strength",
      bodyPart: "胸",
      notes: "",
    };
    const sets: WorkoutSet[] = [8, 9].map((reps, index) => ({
      ...baseRecord(),
      sessionId: "session-1",
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      order: index + 1,
      reps,
      weight: 40,
      difficulty: 7,
    }));

    expect(summarizeSessionExercises("session-1", sets, [exercise])).toEqual([
      {
        exerciseId: exercise.id,
        exerciseName: "卧推",
        bodyPart: "胸",
        setCount: 2,
        repsLabel: "8–9 次",
      },
    ]);
  });
});
