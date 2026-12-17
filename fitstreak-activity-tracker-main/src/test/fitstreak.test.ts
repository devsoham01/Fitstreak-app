import { describe, it, expect } from "vitest";
import {
  addDays,
  coachTips,
  currentStreak,
  getBadges,
  goalMessage,
  inactiveFor3Days,
  timerMinutes,
  validateLog,
  weekStats,
  type BadgeId,
  type Log,
} from "../lib/fitstreak";

const T = "2026-12-12";
const base = { date: T, activity: "Running", minutes: "30", energy: "3", note: "" };
const log = (date: string, minutes = 10, energy = 3, activity: Log["activity"] = "Yoga"): Log => ({ id: `${date}-${activity}`, date, activity, minutes, energy, note: "" });
const consecutive = (days: number): Log[] => Array.from({ length: days }, (_, index) => log(addDays(T, -index)));
const unlocked = (logs: Log[], id: BadgeId, goal = 300) => getBadges(logs, T, goal).find((badge) => badge.id === id)?.unlocked;

describe("validateLog", () => {
  it("accepts valid input", () => expect(validateLog(base, T).ok).toBe(true));
  it("rejects future date", () => expect(validateLog({ ...base, date: "2026-12-13" }, T).ok).toBe(false));
  it("rejects invalid date", () => expect(validateLog({ ...base, date: "2026-02-30" }, T).ok).toBe(false));
  it("rejects zero, decimal, blank minutes", () => {
    for (const m of ["0", "2.5", "", "-3"]) expect(validateLog({ ...base, minutes: m }, T).ok).toBe(false);
  });
  it("rejects energy outside 1-5", () => expect(validateLog({ ...base, energy: "6" }, T).ok).toBe(false));
  it("rejects unknown activity", () => expect(validateLog({ ...base, activity: "Swim" }, T).ok).toBe(false));
});

describe("dashboard", () => {
  it("counts last 7 days including today", () => {
    const s = weekStats([log(T, 20), log("2026-12-06", 30), log("2026-12-05", 99)], T);
    expect(s.total).toBe(50);
    expect(s.activeDays).toBe(2);
  });
  it("alerts after 3 days without activity", () => {
    expect(inactiveFor3Days([log("2026-12-09")], T)).toBe(true);
    expect(inactiveFor3Days([log("2026-12-10")], T)).toBe(false);
  });
  it("goal message", () => {
    expect(goalMessage(250, 300).text).toBe("You're 50 minutes short of this week's goal.");
    expect(goalMessage(300, 300).done).toBe(true);
  });
});

describe("current streak", () => {
  it("counts consecutive active days including today", () => {
    expect(currentStreak([...consecutive(3), log("2026-12-08")], T)).toBe(3);
  });
  it("keeps a streak that ended yesterday while today is still unlogged", () => {
    expect(currentStreak([log("2026-12-11"), log("2026-12-10")], T)).toBe(2);
  });
  it("returns zero after a gap of two inactive days", () => {
    expect(currentStreak([log("2026-12-09")], T)).toBe(0);
  });
});

describe("badges", () => {
  it("unlocks First Step at exactly 1 log", () => {
    expect(unlocked([], "first")).toBe(false);
    expect(unlocked([log(T)], "first")).toBe(true);
  });
  it("unlocks 3-Day Streak at exactly 3 consecutive days", () => {
    expect(unlocked(consecutive(2), "streak3")).toBe(false);
    expect(unlocked(consecutive(3), "streak3")).toBe(true);
  });
  it("unlocks 7-Day Warrior at exactly 7 consecutive days", () => {
    expect(unlocked(consecutive(6), "streak7")).toBe(false);
    expect(unlocked(consecutive(7), "streak7")).toBe(true);
  });
  it("unlocks Goal Crusher at exactly 100% of the weekly goal", () => {
    expect(unlocked([log(T, 299)], "goal")).toBe(false);
    expect(unlocked([log(T, 300)], "goal")).toBe(true);
  });
});

describe("workout timer", () => {
  it("rounds elapsed time to minutes with a minimum of 1", () => {
    expect(timerMinutes(0)).toBe(1);
    expect(timerMinutes(89000)).toBe(1);
    expect(timerMinutes(90000)).toBe(2);
    expect(timerMinutes(150000)).toBe(3);
  });
});

describe("smart activity coach", () => {
  it("returns two tips with activity, energy and remaining-goal insight", () => {
    const tips = coachTips([
      log(T, 40, 5, "Running"),
      log("2026-12-11", 10, 3, "Yoga"),
    ], T, 300);
    expect(tips).toHaveLength(2);
    expect(tips[0]).toContain("Running");
    expect(tips[0]).toContain("walking");
    expect(tips[1]).toContain("4.0/5");
    expect(tips[1]).toContain("250 minutes");
  });

  it("returns two encouraging tips when the week has no logs", () => {
    const tips = coachTips([], T, 300);
    expect(tips).toHaveLength(2);
    expect(tips[1]).toContain("300 minutes");
  });
});
