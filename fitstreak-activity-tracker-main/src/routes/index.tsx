import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Activity, Dumbbell, History as HistoryIcon, LayoutDashboard, Plus, RefreshCw, Timer as TimerIcon, Trash2 } from "lucide-react";
import { sampleLogs, timerMinutes, toISO, type Activity as ActivityType, type Log } from "@/lib/fitstreak";
import { LogForm, type LogPrefill } from "@/components/fit/LogForm";
import { Dashboard } from "@/components/fit/Dashboard";
import { History } from "@/components/fit/History";
import { WorkoutTimer } from "@/components/fit/WorkoutTimer";
import { GymMode as GymModeView } from "@/components/fit/GymMode";
import { UserNameModal } from "@/components/fit/UserNameModal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FitStreak — Student Activity Tracker" },
      { name: "description", content: "Log workouts, track weekly active minutes and keep your fitness streak alive." },
      { property: "og:title", content: "FitStreak — Student Activity Tracker" },
      { property: "og:description", content: "Log workouts, track weekly active minutes and keep your fitness streak alive." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const KEY = "fitstreak:v1";
const USER_NAME_KEY = "fitstreak_user_name";
type Tab = "dash" | "timer" | "log" | "history";
type TimerPrefill = LogPrefill & { id: number };

function Index() {
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState("");
  const [logs, setLogs] = useState<Log[]>([]);
  const [goal, setGoal] = useState(300);
  const [tab, setTab] = useState<Tab>("dash");
  const [flash, setFlash] = useState("");
  const [timerWarning, setTimerWarning] = useState(false);
  const [prefill, setPrefill] = useState<TimerPrefill | null>(null);
  const [timerResetToken, setTimerResetToken] = useState(0);
  const [gymMode, setGymMode] = useState(false);
  const [gymTransitioning, setGymTransitioning] = useState(false);
  const [gymTransitionLeaving, setGymTransitionLeaving] = useState(false);
  const [gymExiting, setGymExiting] = useState(false);
  const [gymProgress, setGymProgress] = useState(0);
  const [userNameReady, setUserNameReady] = useState(false);
  const [userName, setUserName] = useState("");
  const [userNameModalOpen, setUserNameModalOpen] = useState(false);
  const [userNameModalMode, setUserNameModalMode] = useState<"welcome" | "edit">("welcome");
  const [userNameError, setUserNameError] = useState("");
  const logSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let savedName = "";
    try {
      savedName = localStorage.getItem(USER_NAME_KEY)?.trim() ?? "";
    } catch {
      setUserNameError("Your name could not be read from this browser. Check storage permissions and try again.");
    }

    setUserName(savedName);
    setUserNameModalMode(savedName ? "edit" : "welcome");
    setUserNameModalOpen(!savedName);
    setUserNameReady(true);
  }, []);

  useEffect(() => {
    if (!gymTransitioning) return;

    const startedAt = performance.now();
    let frame = 0;
    const updateProgress = (now: number) => {
      const progress = Math.min(((now - startedAt) / 2000) * 100, 100);
      setGymProgress(progress);
      if (progress < 100) {
        frame = window.requestAnimationFrame(updateProgress);
        return;
      }

      setGymMode(true);
      setGymTransitionLeaving(true);
      window.setTimeout(() => {
        setGymTransitioning(false);
        setGymTransitionLeaving(false);
      }, 500);
    };

    frame = window.requestAnimationFrame(updateProgress);
    return () => window.cancelAnimationFrame(frame);
  }, [gymTransitioning]);

  useEffect(() => {
    const t = toISO(new Date());
    setToday(t);
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d: unknown = JSON.parse(raw);
        if (d && typeof d === "object" && "logs" in d && Array.isArray(d.logs)) setLogs(d.logs);
        if (d && typeof d === "object" && "goal" in d && typeof d.goal === "number") setGoal(d.goal);
      } else setLogs(sampleLogs(t));
    } catch {
      setLogs(sampleLogs(t));
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify({ logs, goal }));
  }, [logs, goal, ready]);

  const editUserName = () => {
    if (!userNameReady) return;
    setUserNameModalMode(userName ? "edit" : "welcome");
    setUserNameError("");
    setUserNameModalOpen(true);
  };
  const saveUserName = (value: string) => {
    const normalized = value.trim();
    if (!normalized) return;
    try {
      localStorage.setItem(USER_NAME_KEY, normalized);
    } catch {
      setUserNameError("Your name could not be saved in this browser. Check storage permissions and try again.");
      return;
    }
    setUserName(normalized);
    setUserNameError("");
    setUserNameModalOpen(false);
  };

  const hasSample = logs.some((l) => l.sample);
  const add = (v: Omit<Log, "id">) => {
    setLogs((p) => [...p, { ...v, id: `${Date.now()}` }]);
    setPrefill(null);
    setTimerWarning(false);
    setTimerResetToken((token) => token + 1);
    setFlash("Activity logged! 💪");
    setTimeout(() => setFlash(""), 2500);
  };
  const fillFromTimer = (activity: ActivityType | "", elapsedMs: number, source: "pause" | "save") => {
    if (elapsedMs < 60_000) {
      if (source !== "save") return;
      setPrefill(null);
      setFlash("");
      setTimerWarning(true);
    } else {
      const minutes = timerMinutes(elapsedMs);
      setPrefill({ ...(activity ? { activity } : {}), minutes, id: Date.now() });
      setTimerWarning(false);
      setFlash(activity
        ? `${minutes} min of ${activity} added below. Rate your energy and save when ready.`
        : `${minutes} min added to the minutes field. Choose an activity and save when ready.`);
    }
    setTab("log");
    if (source === "save") {
      window.requestAnimationFrame(() => {
        logSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };
  const toggleSamples = () => {
    if (hasSample) setLogs((current) => current.filter((log) => !log.sample));
    else setLogs((current) => [...current, ...sampleLogs(today)]);
  };
  const enterGymMode = () => {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate([200, 100, 400, 100, 800]);
      }
    } catch {
      // Vibration is optional and may be denied by the browser.
    }

    try {
      const audio = new AudioContext();
      const now = audio.currentTime;
      void audio.resume().catch(() => {});
      window.setTimeout(() => {
        void audio.close().catch(() => {});
      }, 2400);

      const master = audio.createGain();
      master.gain.setValueAtTime(0.62, now);
      const softener = audio.createBiquadFilter();
      softener.type = "lowpass";
      softener.frequency.setValueAtTime(1500, now);
      softener.frequency.exponentialRampToValueAtTime(2100, now + 1.7);
      softener.Q.setValueAtTime(0.55, now);
      master.connect(softener);
      softener.connect(audio.destination);

      const buildSweepTone = (type: OscillatorType, startHz: number, endHz: number, peakGain: number) => {
        const oscillator = audio.createOscillator();
        const toneGain = audio.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(startHz, now);
        oscillator.frequency.exponentialRampToValueAtTime(endHz, now + 1.72);
        toneGain.gain.setValueAtTime(0.0001, now);
        toneGain.gain.linearRampToValueAtTime(peakGain, now + 0.2);
        toneGain.gain.linearRampToValueAtTime(peakGain * 0.58, now + 1.45);
        toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.92);
        oscillator.connect(toneGain);
        toneGain.connect(master);
        oscillator.start(now);
        oscillator.stop(now + 1.95);
      };

      buildSweepTone("sine", 82, 330, 0.12);
      buildSweepTone("triangle", 123, 392, 0.035);

      const noiseBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 1.45), audio.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      for (let index = 0; index < noiseData.length; index += 1) {
        noiseData[index] = Math.random() * 2 - 1;
      }
      const noise = audio.createBufferSource();
      const noiseFilter = audio.createBiquadFilter();
      const noiseGain = audio.createGain();
      noise.buffer = noiseBuffer;
      noiseFilter.type = "lowpass";
      noiseFilter.frequency.setValueAtTime(500, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(1100, now + 1.25);
      noiseFilter.Q.setValueAtTime(0.4, now);
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(0.018, now + 0.25);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start(now + 0.08);
      noise.stop(now + 1.45);

      const accentAt = now + 1.82;
      const bass = audio.createOscillator();
      const bassGain = audio.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(72, accentAt);
      bass.frequency.exponentialRampToValueAtTime(48, accentAt + 0.24);
      bassGain.gain.setValueAtTime(0.0001, accentAt);
      bassGain.gain.exponentialRampToValueAtTime(0.22, accentAt + 0.018);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, accentAt + 0.34);
      bass.connect(bassGain);
      bassGain.connect(master);
      bass.start(accentAt);
      bass.stop(accentAt + 0.36);

      const chime = audio.createOscillator();
      const chimeGain = audio.createGain();
      chime.type = "sine";
      chime.frequency.setValueAtTime(220, accentAt);
      chime.frequency.exponentialRampToValueAtTime(294, accentAt + 0.18);
      chimeGain.gain.setValueAtTime(0.0001, accentAt);
      chimeGain.gain.exponentialRampToValueAtTime(0.045, accentAt + 0.025);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, accentAt + 0.42);
      chime.connect(chimeGain);
      chimeGain.connect(master);
      chime.start(accentAt);
      chime.stop(accentAt + 0.44);
    } catch {
      // Audio may be unavailable or blocked; the visual transition still runs.
    }

    setGymProgress(0);
    setGymTransitioning(true);
  };
  const exitGymMode = () => {
    setGymExiting(true);
    window.setTimeout(() => {
      setGymMode(false);
      setGymExiting(false);
    }, 350);
  };
  const transitionHue = 210 - (gymProgress / 100) * 185;
  const navigateToTab = (nextTab: Tab) => {
    setTab(nextTab);
    document.getElementById(nextTab)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {gymMode ? (
        <GymModeView
          onExit={exitGymMode}
          exiting={gymExiting}
          userName={userName || "there"}
          onEditUserName={editUserName}
        />
      ) : (
      <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col px-4 pb-28 pt-6 md:max-w-5xl">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-primary p-2 text-primary-foreground">
              <Activity className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-3xl font-bold tracking-tight">Fit<span className="text-primary-strong">Streak</span></h1>
              <p className="text-xs leading-5 text-muted-foreground sm:text-sm">
                Hello{" "}
                <button
                  type="button"
                  title="Click to edit name"
                  onClick={editUserName}
                  className="user-name-trigger font-semibold text-primary-strong"
                >
                  {userName || "there"}
                </button>
                , welcome to FitStreak
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button onClick={enterGymMode} disabled={!ready || gymTransitioning} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#1a1d21] px-4 py-1.5 text-xs font-bold tracking-wide text-orange-300 shadow-md transition hover:bg-[#262a2f] hover:text-orange-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 disabled:opacity-50">
              <Dumbbell className="size-4" aria-hidden="true" />
              GYM MODE
            </button>
            <button disabled={!ready} onClick={toggleSamples} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-input px-3 py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-50">
              {hasSample ? <Trash2 className="size-3.5" aria-hidden="true" /> : <RefreshCw className="size-3.5" aria-hidden="true" />}
              <span className="hidden sm:inline">{hasSample ? "Clear Sample Data" : "Load Sample Data"}</span>
              <span className="sm:hidden">{hasSample ? "Clear samples" : "Samples"}</span>
            </button>
          </div>
        </header>

        {!ready ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <main className="grid flex-1 gap-6 md:grid-cols-2">
            <div id="dash" className="block scroll-mt-6">
              <Dashboard logs={logs} today={today} goal={goal} onGoal={setGoal} name={userName} />
            </div>
            <div className="space-y-6">
              <div id="timer" className="block scroll-mt-6">
                <WorkoutTimer resetToken={timerResetToken} onSaveToLog={fillFromTimer} />
              </div>
              <section id="log" ref={logSectionRef} className="block scroll-mt-6 rounded-3xl border border-border bg-card p-5">
                <h2 className="mb-4 font-display text-xl font-bold">Log activity</h2>
                {flash && <p role="status" className="mb-3 rounded-xl bg-success/15 px-3 py-2 text-sm font-semibold text-success">{flash}</p>}
                {timerWarning && <p role="status" className="mb-3 rounded-xl bg-muted px-3 py-2 text-sm font-medium text-muted-foreground">Please complete at least 1 minute to save your activity.</p>}
                <LogForm key={prefill?.id ?? "new"} today={today} {...(prefill ? { prefill } : {})} onSave={add} />
              </section>
              <div id="history" className="block scroll-mt-6">
                <h2 className="mb-3 font-display text-xl font-bold">Saved history</h2>
                <History
                  logs={logs}
                  today={today}
                  onUpdate={(id, v) => setLogs((p) => p.map((l) => (l.id === id ? { ...l, ...v, id } : l)))}
                  onDelete={(id) => setLogs((p) => p.filter((l) => l.id !== id))}
                />
              </div>
            </div>
          </main>
        )}

        <footer className="mt-10 text-center text-xs text-muted-foreground">
          For educational &amp; fitness tracking purposes only; not medical advice.
        </footer>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card/95 backdrop-blur md:hidden" aria-label="Sections">
        <div className="mx-auto grid max-w-xl grid-cols-4">
          {([
            ["dash", LayoutDashboard, "Dashboard"],
            ["timer", TimerIcon, "Timer"],
            ["log", Plus, "Log"],
            ["history", HistoryIcon, "History"],
          ] as const).map(([key, Icon, label]) => (
            <button key={key} onClick={() => navigateToTab(key)} aria-pressed={tab === key} className={`flex min-h-16 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition ${tab === key ? "text-primary-strong" : "text-muted-foreground"}`}>
              <Icon className="size-5" aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </nav>
      </div>
      )}

      {gymTransitioning && (
        <div className={`gym-transition-overlay fixed inset-0 z-50 flex items-center justify-center overflow-hidden px-5 text-white transition-opacity duration-500 ${gymTransitionLeaving ? "opacity-0" : "opacity-100"}`} role="status" aria-live="polite" aria-label={`Entering Gym Mode: ${Math.floor(gymProgress)} percent`}>
          <div className="gym-particle-field" aria-hidden="true">
            <span /><span /><span /><span /><span /><span /><span /><span />
          </div>
          <div className={`gym-transition-core relative flex size-64 max-w-[72vw] items-center justify-center sm:size-72 ${gymProgress >= 100 ? "is-complete" : ""}`}>
            <svg className="absolute inset-0 size-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={`hsl(${transitionHue} 100% 62%)`}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="314"
                strokeDashoffset={314 - (314 * gymProgress) / 100}
                className="gym-progress-ring"
                style={{
                  filter: `drop-shadow(0 0 4px hsl(${transitionHue} 100% 68% / 0.95)) drop-shadow(0 0 16px hsl(${transitionHue} 100% 60% / 0.55))`,
                }}
              />
            </svg>
            <div className="relative z-10 flex flex-col items-center">
              {gymProgress >= 100 ? (
                <div className="gym-emblem flex size-20 items-center justify-center rounded-3xl border border-orange-300/50 bg-orange-400/10 text-orange-200">
                  <Dumbbell className="size-9" aria-hidden="true" />
                </div>
              ) : (
                <span className="font-display text-5xl font-bold tabular-nums tracking-tight">{Math.floor(gymProgress)}<span className="text-2xl text-white/60">%</span></span>
              )}
              <span className="mt-4 text-[10px] font-bold uppercase tracking-[0.35em] text-white/55">{gymProgress >= 100 ? "GYM" : "POWERING UP"}</span>
            </div>
          </div>
        </div>
      )}
      {userNameReady && (
        <UserNameModal
          open={userNameModalOpen}
          mode={userNameModalMode}
          name={userName}
          error={userNameError}
          onOpenChange={setUserNameModalOpen}
          onSave={saveUserName}
        />
      )}
    </>
  );
}
