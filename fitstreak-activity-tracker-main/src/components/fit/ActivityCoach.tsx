import { Lightbulb, Sparkles } from "lucide-react";
import { coachTips, type Log } from "@/lib/fitstreak";

export function ActivityCoach({ logs, today, goal, name }: { logs: Log[]; today: string; goal: number; name: string }) {
  const tips = coachTips(logs, today, goal);
  const personalizedTips = name.trim() ? tips.map((tip) => `${name.trim()}! ${tip}`) : tips;

  return (
    <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="coach-title">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-5 text-primary-strong" aria-hidden="true" />
        <div>
          <h3 id="coach-title" className="text-sm font-semibold">Smart Activity Coach</h3>
          <p className="text-xs text-muted-foreground">Two ideas based on your last 7 days</p>
        </div>
      </div>
      <ul className="space-y-2">
        {personalizedTips.map((tip, index) => (
          <li key={tip} className="flex gap-3 rounded-2xl bg-muted/70 p-3 text-sm leading-5">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-background text-xs font-bold text-primary-strong">
              {index + 1}
            </span>
            <span>{tip}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-4 text-muted-foreground">
        <Lightbulb className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        General educational suggestions only, not medical advice.
      </p>
    </section>
  );
}
