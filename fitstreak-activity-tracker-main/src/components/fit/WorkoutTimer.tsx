import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Save, Timer as TimerIcon } from "lucide-react";
import { ACTIVITIES, type Activity } from "@/lib/fitstreak";

interface Props {
  onSaveToLog: (activity: Activity | "", elapsedMs: number, source: "pause" | "save") => void;
  resetToken?: number;
}

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function WorkoutTimer({ onSaveToLog, resetToken = 0 }: Props) {
  const [activity, setActivity] = useState<Activity | "">("");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [runningSince, setRunningSince] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    setElapsedMs(0);
    setRunningSince(null);
    setNow(0);
  }, [resetToken]);

  useEffect(() => {
    if (runningSince === null) return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [runningSince]);

  const shownMs = runningSince === null ? elapsedMs : elapsedMs + Math.max(0, now - runningSince);
  const running = runningSince !== null;

  const toggleRunning = () => {
    const timestamp = Date.now();
    if (runningSince === null) {
      setNow(timestamp);
      setRunningSince(timestamp);
    } else {
      const elapsed = elapsedMs + Math.max(0, timestamp - runningSince);
      setElapsedMs(elapsed);
      setRunningSince(null);
      onSaveToLog(activity, elapsed, "pause");
    }
  };

  const reset = () => {
    setRunningSince(null);
    setElapsedMs(0);
    setNow(0);
  };

  const saveToLog = () => {
    if (!activity) return;
    const timestamp = Date.now();
    const elapsed = elapsedMs + (runningSince === null ? 0 : Math.max(0, timestamp - runningSince));
    if (runningSince !== null) {
      setElapsedMs(elapsed);
      setRunningSince(null);
    }
    onSaveToLog(activity, elapsed, "save");
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-5" aria-labelledby="timer-title">
      <div className="mb-4 flex items-center gap-2">
        <span className="rounded-xl bg-accent p-2 text-accent-foreground">
          <TimerIcon className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="timer-title" className="font-display text-xl font-bold">Workout timer</h2>
          <p className="text-xs text-muted-foreground">Time a session, then send it to your log.</p>
        </div>
      </div>

      <label className="block text-sm font-medium">
        Activity
        <select
          value={activity}
          onChange={(event) => setActivity(ACTIVITIES.find((item) => item === event.target.value) ?? "")}
          className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base outline-hidden focus:ring-2 focus:ring-ring sm:text-sm"
        >
          <option value="">Choose activity…</option>
          {ACTIVITIES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>

      <div className="my-5 rounded-2xl bg-muted py-5 text-center">
        <p className="font-display text-5xl font-bold tabular-nums tracking-tight" aria-label="Elapsed time">
          {formatTime(shownMs)}
        </p>
        <p className="mt-1 text-xs font-medium text-muted-foreground">{running ? "Timer running" : shownMs > 0 ? "Timer paused" : "Ready when you are"}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={toggleRunning}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:opacity-90"
        >
          {running ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          {running ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-input px-4 py-2.5 text-sm font-semibold transition hover:bg-accent"
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Reset
        </button>
        <button
          type="button"
          disabled={!activity}
          onClick={saveToLog}
          className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-hero px-4 py-2.5 text-sm font-bold text-hero-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="size-4" aria-hidden="true" /> Save to Log
        </button>
      </div>
      {!activity && <p className="mt-2 text-center text-xs text-muted-foreground">Choose an activity to enable Save to Log.</p>}
    </section>
  );
}
