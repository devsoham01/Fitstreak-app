import { describe, expect, it } from "vitest";
import {
  EXERCISES_BY_BODY_PART,
  GYM_BODY_PARTS,
  emptyGymRecordInput,
  exercisesForBodyPart,
  gymInactiveDays,
  gymWeekStats,
  validateGymRecord,
  weekdayForDate,
  type GymRecord,
} from "@/lib/gym";
import { addDays } from "@/lib/fitstreak";

const TODAY = "2026-12-17";
const record = (
  date: string,
  bodyPart: string,
  minutes: number,
  id = `${date}-${bodyPart}`,
): GymRecord => ({
  id,
  date,
  dayOfWeek: weekdayForDate(date),
  bodyPart,
  exercise: "Custom exercise",
  minutes,
  energy: 4,
  createdAt: Date.parse(`${date}T12:00:00`),
});

describe("Gym Mode presets and form validation", () => {
  it("provides body-part-dependent exercise suggestions and allows custom body parts", () => {
    expect(exercisesForBodyPart("Chest")).toEqual(EXERCISES_BY_BODY_PART.Chest);
    expect(GYM_BODY_PARTS).toContain("Core & Conditioning");
    expect(exercisesForBodyPart("Custom body part")).toEqual([]);
  });

  it("defaults the editable day field from the selected date", () => {
    expect(emptyGymRecordInput(TODAY).dayOfWeek).toBe("Thursday");
    expect(weekdayForDate("2026-02-30")).toBe("");
  });

  it("accepts custom body parts and exercises with positive decimal minutes", () => {
    const result = validateGymRecord(
      {
        date: TODAY,
        dayOfWeek: "Thursday",
        bodyPart: "Mobility",
        exercise: "Band flow",
        minutes: "12.5",
        energy: "3",
      },
      TODAY,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toMatchObject({
        bodyPart: "Mobility",
        exercise: "Band flow",
        minutes: 12.5,
      });
    }
  });

  it("rejects missing values, invalid dates, future dates, nonpositive minutes, and invalid energy", () => {
    const input = {
      date: TODAY,
      dayOfWeek: "Thursday",
      bodyPart: "Chest",
      exercise: "Flat Barbell Bench Press",
      minutes: "30",
      energy: "4",
    };
    for (const minutes of ["", "0", "-1"]) {
      expect(validateGymRecord({ ...input, minutes }, TODAY).ok).toBe(false);
    }
    expect(validateGymRecord({ ...input, date: "2026-02-30" }, TODAY).ok).toBe(false);
    expect(validateGymRecord({ ...input, date: addDays(TODAY, 1) }, TODAY).ok).toBe(false);
    expect(validateGymRecord({ ...input, energy: "6" }, TODAY).ok).toBe(false);
    expect(validateGymRecord({ ...input, exercise: "" }, TODAY).ok).toBe(false);
  });
});

describe("Gym Mode dashboard stats", () => {
  it("totals minutes by body part and counts distinct active days in the last seven days", () => {
    const stats = gymWeekStats(
      [
        record(TODAY, "Chest", 35),
        record(TODAY, "Chest", 15, "second-today"),
        record(addDays(TODAY, -6), "Back", 40),
        record(addDays(TODAY, -7), "Legs", 90),
      ],
      TODAY,
    );

    expect(stats.total).toBe(90);
    expect(stats.activeDays).toBe(2);
    expect(stats.byBodyPart).toEqual([
      { bodyPart: "Chest", minutes: 50 },
      { bodyPart: "Back", minutes: 40 },
    ]);
  });

  it("reports days since the most recent log and handles an empty history", () => {
    expect(gymInactiveDays([], TODAY)).toBeNull();
    expect(gymInactiveDays([record(addDays(TODAY, -3), "Legs", 30)], TODAY)).toBe(3);
    expect(gymInactiveDays([record(TODAY, "Back", 30)], TODAY)).toBe(0);
  });
});
