import { addDays, toISO } from "@/lib/fitstreak";

export const GYM_STORAGE_KEY = "fitstreak:gym:v1";

export const GYM_BODY_PARTS = [
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core & Conditioning",
] as const;

export type GymBodyPart = (typeof GYM_BODY_PARTS)[number];

export const GYM_WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export interface GymRecord {
  id: string;
  date: string;
  dayOfWeek: string;
  bodyPart: string;
  exercise: string;
  minutes: number;
  energy: number;
  createdAt: number;
}

export interface GymRecordInput {
  date: string;
  dayOfWeek: string;
  bodyPart: string;
  exercise: string;
  minutes: string;
  energy: string;
}

export type GymRecordErrors = Partial<Record<keyof GymRecordInput, string>>;

export interface GymStoredData {
  version: 1;
  goal: number;
  records: GymRecord[];
}

export const EXERCISES_BY_BODY_PART: Readonly<Record<GymBodyPart, readonly string[]>> = {
  Chest: [
    "Flat Barbell Bench Press",
    "Incline Dumbbell Press",
    "Chest Dips (or Machine Press)",
    "Cable Crossover (High-to-Low)",
    "Pec Deck Machine Flye",
  ],
  Back: [
    "Wide-Grip Lat Pulldown",
    "Bent-Over Barbell Row",
    "Seated Cable Row (Neutral Grip)",
    "Single-Arm Dumbbell Row",
    "Dumbbell Shrugs",
  ],
  Legs: [
    "Barbell Back Squat",
    "Romanian Deadlift (RDL)",
    "Leg Press",
    "Lying Leg Curl",
    "Leg Extension",
    "Standing Calf Raise",
  ],
  Shoulders: [
    "Seated Dumbbell Overhead Press",
    "Dumbbell Lateral Raise",
    "Reverse Pec Deck Flye",
    "Cable Face Pull",
  ],
  Arms: [
    "EZ-Bar Bicep Curl",
    "Incline Dumbbell Curl",
    "Dumbbell Hammer Curl",
    "Close-Grip Bench Press",
    "Cable Tricep Rope Pushdown",
    "Overhead Dumbbell Tricep Extension",
    "Dumbbell Wrist Curl",
  ],
  "Core & Conditioning": [
    "Hanging Leg Raise",
    "Cable Crunch",
    "Cable Woodchopper",
    "Forearm Plank",
  ],
};

export function exercisesForBodyPart(bodyPart: string): readonly string[] {
  const preset = GYM_BODY_PARTS.find((part) => part === bodyPart);
  return preset ? EXERCISES_BY_BODY_PART[preset] : [];
}

export function isValidGymDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return Number.isFinite(date.getTime()) && toISO(date) === value;
}

export function weekdayForDate(value: string): string {
  if (!isValidGymDate(value)) return "";
  const weekday = new Date(`${value}T00:00:00`).getDay();
  return GYM_WEEKDAYS[(weekday + 6) % 7] ?? "";
}

export function emptyGymRecordInput(today: string): GymRecordInput {
  return {
    date: today,
    dayOfWeek: weekdayForDate(today),
    bodyPart: "",
    exercise: "",
    minutes: "",
    energy: "",
  };
}

export function validateGymRecord(
  input: GymRecordInput,
  today: string,
):
  | { ok: true; value: Omit<GymRecord, "id" | "createdAt"> }
  | { ok: false; errors: GymRecordErrors } {
  const errors: GymRecordErrors = {};
  const date = input.date.trim();
  const dayOfWeek = input.dayOfWeek.trim();
  const bodyPart = input.bodyPart.trim();
  const exercise = input.exercise.trim();
  const minutesValue = input.minutes.trim();
  const minutes = Number(minutesValue);
  const energy = Number(input.energy);

  if (!date) errors.date = "Please choose a date.";
  else if (!isValidGymDate(date)) errors.date = "Enter a valid date.";
  else if (date > today) errors.date = "You can't log a workout in the future.";

  if (!GYM_WEEKDAYS.some((day) => day === dayOfWeek))
    errors.dayOfWeek = "Choose a day of the week.";
  if (!bodyPart) errors.bodyPart = "Enter a body part.";
  else if (bodyPart.length > 60) errors.bodyPart = "Body part must be 60 characters or fewer.";
  if (!exercise) errors.exercise = "Enter an exercise.";
  else if (exercise.length > 100) errors.exercise = "Exercise must be 100 characters or fewer.";
  if (!minutesValue) errors.minutes = "Enter workout minutes.";
  else if (!Number.isFinite(minutes) || minutes <= 0)
    errors.minutes = "Minutes must be greater than 0.";
  else if (minutes > 1440) errors.minutes = "Minutes can't exceed 1440 (one day).";
  if (!input.energy) errors.energy = "Rate your energy from 1 to 5.";
  else if (!Number.isInteger(energy) || energy < 1 || energy > 5)
    errors.energy = "Energy must be 1 to 5.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { date, dayOfWeek, bodyPart, exercise, minutes, energy },
  };
}

export function gymWeekStats(records: GymRecord[], today: string) {
  const start = addDays(today, -6);
  const weekRecords = records.filter((record) => record.date >= start && record.date <= today);
  const byBodyPart = new Map<string, number>();
  for (const record of weekRecords) {
    byBodyPart.set(record.bodyPart, (byBodyPart.get(record.bodyPart) ?? 0) + record.minutes);
  }

  return {
    total: weekRecords.reduce((sum, record) => sum + record.minutes, 0),
    activeDays: new Set(weekRecords.map((record) => record.date)).size,
    byBodyPart: [...byBodyPart.entries()]
      .map(([bodyPart, minutes]) => ({ bodyPart, minutes }))
      .sort((a, b) => b.minutes - a.minutes || a.bodyPart.localeCompare(b.bodyPart)),
  };
}

export function gymInactiveDays(records: GymRecord[], today: string): number | null {
  const latestDate = records.reduce<string | null>(
    (latest, record) =>
      record.date <= today && (!latest || record.date > latest) ? record.date : latest,
    null,
  );
  if (!latestDate) return null;

  const utcDay = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1) / 86_400_000;
  };
  return utcDay(today) - utcDay(latestDate);
}

export function isGymStoredData(value: unknown): value is GymStoredData {
  if (!value || typeof value !== "object") return false;
  if (!("version" in value) || value.version !== 1) return false;
  if (
    !("goal" in value) ||
    typeof value.goal !== "number" ||
    !Number.isFinite(value.goal) ||
    value.goal <= 0
  )
    return false;
  if (!("records" in value) || !Array.isArray(value.records)) return false;

  return value.records.every((record: unknown) => {
    if (!record || typeof record !== "object") return false;
    return (
      "id" in record &&
      typeof record.id === "string" &&
      "date" in record &&
      typeof record.date === "string" &&
      isValidGymDate(record.date) &&
      "dayOfWeek" in record &&
      typeof record.dayOfWeek === "string" &&
      GYM_WEEKDAYS.some((day) => day === record.dayOfWeek) &&
      "bodyPart" in record &&
      typeof record.bodyPart === "string" &&
      record.bodyPart.length > 0 &&
      "exercise" in record &&
      typeof record.exercise === "string" &&
      record.exercise.length > 0 &&
      "minutes" in record &&
      typeof record.minutes === "number" &&
      Number.isFinite(record.minutes) &&
      record.minutes > 0 &&
      "energy" in record &&
      typeof record.energy === "number" &&
      Number.isInteger(record.energy) &&
      record.energy >= 1 &&
      record.energy <= 5 &&
      "createdAt" in record &&
      typeof record.createdAt === "number" &&
      Number.isFinite(record.createdAt)
    );
  });
}
