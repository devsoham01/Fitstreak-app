export const ACTIVITIES = ["Walking", "Cycling", "Sports", "Running", "Yoga", "Workout"] as const;
export type Activity = (typeof ACTIVITIES)[number];

export interface Log {
  id: string;
  date: string; // YYYY-MM-DD
  activity: Activity;
  minutes: number;
  energy: number;
  note: string;
  sample?: boolean;
}

export interface LogInput {
  date: string;
  activity: string;
  minutes: string;
  energy: string;
  note: string;
}

export type LogErrors = Partial<Record<keyof LogInput, string>>;

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
  dt.setDate(dt.getDate() + n);
  return toISO(dt);
}

function isValidISO(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
  return toISO(dt) === s;
}

function isActivity(s: string): s is Activity {
  return ACTIVITIES.some((a) => a === s);
}

export function validateLog(
  input: LogInput,
  today: string,
): { ok: true; value: Omit<Log, "id"> } | { ok: false; errors: LogErrors } {
  const errors: LogErrors = {};
  const date = input.date.trim();
  if (!date) errors.date = "Please choose a date.";
  else if (!isValidISO(date)) errors.date = "That date isn't valid.";
  else if (date > today) errors.date = "You can't log an activity in the future.";

  if (!input.activity) errors.activity = "Please choose an activity.";
  else if (!isActivity(input.activity)) errors.activity = "Pick an activity from the list.";

  const min = input.minutes.trim();
  if (!min) errors.minutes = "Please enter the minutes.";
  else if (!/^\d+$/.test(min) || Number(min) <= 0)
    errors.minutes = "Minutes must be a whole number greater than 0.";
  else if (Number(min) > 1440) errors.minutes = "Minutes can't exceed 1440 (one day).";

  const en = Number(input.energy);
  if (!input.energy) errors.energy = "Please rate your energy (1–5).";
  else if (!Number.isInteger(en) || en < 1 || en > 5) errors.energy = "Energy must be 1 to 5.";

  if (input.note.length > 200) errors.note = "Note must be 200 characters or fewer.";

  if (Object.keys(errors).length > 0 || !isActivity(input.activity)) return { ok: false, errors };
  return {
    ok: true,
    value: { date, activity: input.activity, minutes: Number(min), energy: en, note: input.note.trim() },
  };
}

export function weekStats(logs: Log[], today: string) {
  const start = addDays(today, -6);
  const week = logs.filter((l) => l.date >= start && l.date <= today);
  const total = week.reduce((s, l) => s + l.minutes, 0);
  const activeDays = new Set(week.map((l) => l.date)).size;
  const byActivity = ACTIVITIES.map((a) => ({
    activity: a,
    minutes: week.filter((l) => l.activity === a).reduce((s, l) => s + l.minutes, 0),
  }));
  return { total, activeDays, byActivity };
}

/** True when nothing was logged today or in the two days before (3 days). */
export function inactiveFor3Days(logs: Log[], today: string): boolean {
  const start = addDays(today, -2);
  return !logs.some((l) => l.date >= start && l.date <= today);
}

export function goalMessage(total: number, goal: number): { done: boolean; text: string } {
  if (total >= goal) return { done: true, text: `Goal achieved! You hit ${total} of ${goal} minutes this week. 🎉` };
  return { done: false, text: `You're ${goal - total} minutes short of this week's goal.` };
}

/** Consecutive active days ending today, or yesterday when today has no log yet. */
export function currentStreak(logs: Log[], today: string): number {
  const activeDates = new Set(logs.filter((l) => l.date <= today).map((l) => l.date));
  let cursor = activeDates.has(today) ? today : addDays(today, -1);
  if (!activeDates.has(cursor)) return 0;
  let streak = 0;
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export type BadgeId = "first" | "streak3" | "streak7" | "goal";

export interface Badge {
  id: BadgeId;
  name: string;
  requirement: string;
  unlocked: boolean;
}

export function getBadges(logs: Log[], today: string, goal: number): Badge[] {
  const streak = currentStreak(logs, today);
  const total = weekStats(logs, today).total;
  return [
    { id: "first", name: "First Step", requirement: "Log 1 activity", unlocked: logs.length >= 1 },
    { id: "streak3", name: "3-Day Streak", requirement: "Be active 3 days in a row", unlocked: streak >= 3 },
    { id: "streak7", name: "7-Day Warrior", requirement: "Be active 7 days in a row", unlocked: streak >= 7 },
    { id: "goal", name: "Goal Crusher", requirement: "Reach 100% of your weekly goal", unlocked: total >= goal },
  ];
}

export function timerMinutes(milliseconds: number): number {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return 1;
  return Math.max(1, Math.round(milliseconds / 60000));
}

/** Two encouraging, educational tips using only the last 7 days of local logs. */
export function coachTips(logs: Log[], today: string, goal: number): [string, string] {
  const start = addDays(today, -6);
  const week = logs.filter((l) => l.date >= start && l.date <= today);
  const stats = weekStats(logs, today);
  const remaining = Math.max(0, goal - stats.total);

  if (week.length === 0) {
    return [
      "Your week is a fresh start. Try a short walk or another activity you enjoy, then log how it felt.",
      `You have ${remaining} minutes left on this week's goal. Small sessions count, and there is no need to do them all at once.`,
    ];
  }

  const most = stats.byActivity.reduce((best, item) => item.minutes > best.minutes ? item : best);
  const least = stats.byActivity.reduce((best, item) => item.minutes < best.minutes ? item : best);
  const alternative = least.activity === most.activity
    ? stats.byActivity.find((item) => item.activity !== most.activity) ?? least
    : least;
  const averageEnergy = week.reduce((sum, log) => sum + log.energy, 0) / week.length;
  const energyTip = averageEnergy < 3
    ? "A gentler session or a little more rest between activities may suit you."
    : averageEnergy >= 4
      ? "You are finishing with plenty of energy—keep choosing activities that feel enjoyable."
      : "Keep balancing active days with time to recharge.";
  const goalTip = remaining > 0
    ? `You are ${remaining} minutes from your weekly goal; spreading that across a few sessions can keep it manageable.`
    : "You have reached your weekly goal—great work keeping yourself moving.";

  return [
    `${most.activity} is your most-done activity this week. For variety, try a little ${alternative.activity.toLowerCase()}, your least-done activity, if you would enjoy the change.`,
    `Your average energy after activity is ${averageEnergy.toFixed(1)}/5. ${energyTip} ${goalTip}`,
  ];
}

export function sampleLogs(today: string): Log[] {
  return [
    { id: "s1", date: today, activity: "Running", minutes: 30, energy: 4, note: "Morning jog around campus", sample: true },
    { id: "s2", date: addDays(today, -1), activity: "Yoga", minutes: 25, energy: 5, note: "Stretch before exams", sample: true },
    { id: "s3", date: addDays(today, -3), activity: "Sports", minutes: 60, energy: 3, note: "Football with friends", sample: true },
    { id: "s4", date: addDays(today, -5), activity: "Cycling", minutes: 40, energy: 4, note: "", sample: true },
  ];
}
