import { Check, Flame, Footprints, LockKeyhole, Medal, Target, Trophy } from "lucide-react";
import { getBadges, type BadgeId, type Log } from "@/lib/fitstreak";

const badgeIcons: Record<BadgeId, typeof Footprints> = {
  first: Footprints,
  streak3: Flame,
  streak7: Trophy,
  goal: Target,
};

export function StreakBadges({ logs, today, goal, streak }: { logs: Log[]; today: string; goal: number; streak: number }) {
  const badges = getBadges(logs, today, goal);

  return (
    <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="badges-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Medal className="size-5 text-primary-strong" aria-hidden="true" />
          <h3 id="badges-title" className="text-sm font-semibold">Streak &amp; badges</h3>
        </div>
        <p className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
          <Flame className="size-3.5" aria-hidden="true" /> {streak} {streak === 1 ? "day" : "days"}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {badges.map((badge) => {
          const Icon = badgeIcons[badge.id];
          return (
            <li
              key={badge.id}
              className={`rounded-2xl border p-3 ${badge.unlocked ? "border-primary/40 bg-primary/10" : "border-border bg-muted/60"}`}
            >
              <div className="mb-2 flex items-start justify-between gap-1">
                <Icon className={`size-5 ${badge.unlocked ? "text-primary-strong" : "text-muted-foreground"}`} aria-hidden="true" />
                {badge.unlocked
                  ? <Check className="size-4 text-success" aria-label="Unlocked" />
                  : <LockKeyhole className="size-3.5 text-muted-foreground" aria-label="Locked" />}
              </div>
              <p className={`text-xs font-bold ${badge.unlocked ? "" : "text-muted-foreground"}`}>{badge.name}</p>
              <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{badge.requirement}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
