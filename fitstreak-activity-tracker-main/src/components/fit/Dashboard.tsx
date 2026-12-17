import { useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { currentStreak, goalMessage, inactiveFor3Days, weekStats, type Log } from "@/lib/fitstreak";
import { StreakBadges } from "./StreakBadges";
import { ActivityCoach } from "./ActivityCoach";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--primary)"];

export function Dashboard({ logs, today, goal, onGoal, name }: { logs: Log[]; today: string; goal: number; onGoal: (g: number) => void; name: string }) {
  const s = weekStats(logs, today);
  const pct = Math.min(100, Math.round((s.total / goal) * 100));
  const gm = goalMessage(s.total, goal);
  const idle = inactiveFor3Days(logs, today);
  const streak = currentStreak(logs, today);
  const alertNamePrefix = name.trim() ? `${name.trim()}! ` : "";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(goal));
  const [gErr, setGErr] = useState("");

  const saveGoal = () => {
    if (!/^\d+$/.test(draft.trim()) || Number(draft) <= 0) return setGErr("Goal must be a whole number above 0.");
    setGErr("");
    onGoal(Number(draft));
    setEditing(false);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {idle && (
          <div role="status" className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
            ⚠️ {alertNamePrefix}No activity logged for 3 days. Time to move!
          </div>
        )}
        <div role="status" className={`rounded-2xl px-4 py-3 text-sm font-semibold ${gm.done ? "bg-success/15 text-success" : "bg-accent text-accent-foreground"}`}>
          {gm.done ? "🏆 " : "🎯 "}{alertNamePrefix}{gm.text}
        </div>
      </div>

      <section className="rounded-3xl bg-hero p-5 text-hero-foreground shadow-(--shadow-glow)">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest opacity-70">This week · last 7 days</p>
            <p className="mt-1 font-display text-5xl font-bold">{s.total}<span className="ml-1 text-lg font-medium opacity-70">min</span></p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-bold">{s.activeDays}<span className="text-base opacity-70">/7</span></p>
            <p className="text-xs opacity-70">active days</p>
          </div>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-hero-foreground/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Weekly goal progress">
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs">
          <span>{pct}% of goal</span>
          {editing ? (
            <span className="flex items-center gap-1">
              <input aria-label="Weekly goal minutes" inputMode="numeric" value={draft} onChange={(e) => setDraft(e.target.value)} className="w-20 rounded-lg bg-hero-foreground/15 px-2 py-1 text-hero-foreground outline-hidden" />
              <button onClick={saveGoal} className="rounded-lg bg-primary px-2 py-1 font-bold text-primary-foreground">Save</button>
            </span>
          ) : (
            <button onClick={() => { setDraft(String(goal)); setEditing(true); }} className="underline underline-offset-2">
              Goal: {goal} min · Edit
            </button>
          )}
        </div>
        {gErr && <p className="mt-1 text-right text-xs text-primary">{gErr}</p>}
      </section>

      <StreakBadges logs={logs} today={today} goal={goal} streak={streak} />
      <ActivityCoach logs={logs} today={today} goal={goal} name={name} />

      <section className="rounded-3xl border border-border bg-card p-4">
        <h3 className="mb-2 text-sm font-semibold">Minutes by activity</h3>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s.byActivity} margin={{ left: -20, right: 4 }}>
              <XAxis dataKey="activity" tick={{ fontSize: 10 }} interval={0} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }} />
              <Bar dataKey="minutes" radius={[8, 8, 0, 0]}>
                {s.byActivity.map((d, i) => <Cell key={d.activity} fill={COLORS[i] ?? "var(--primary)"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
