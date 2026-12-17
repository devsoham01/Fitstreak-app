import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  CalendarDays,
  Dumbbell,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Save,
  Search,
  Target,
  Timer as TimerIcon,
  Trash2,
  X,
} from "lucide-react";
import { EditableCombobox } from "@/components/fit/EditableCombobox";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  GYM_BODY_PARTS,
  GYM_STORAGE_KEY,
  GYM_WEEKDAYS,
  emptyGymRecordInput,
  exercisesForBodyPart,
  gymInactiveDays,
  gymWeekStats,
  isGymStoredData,
  validateGymRecord,
  weekdayForDate,
  type GymRecord,
  type GymRecordErrors,
  type GymRecordInput,
  type GymStoredData,
} from "@/lib/gym";
import { toISO } from "@/lib/fitstreak";

interface Props {
  onExit: () => void;
  exiting: boolean;
  userName: string;
  onEditUserName: () => void;
}

const BODY_PART_COLORS = ["#62ddff", "#ff6b00", "#a77bff", "#b8ff6a", "#ff548b", "#f7c948"];

function formatElapsed(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function makeRecordId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function fieldError(errors: GymRecordErrors, key: keyof GymRecordInput) {
  return errors[key] ? (
    <p role="alert" className="mt-1 text-xs font-medium text-rose-300">
      {errors[key]}
    </p>
  ) : null;
}

export function GymMode({ onExit, exiting, userName, onEditUserName }: Props) {
  const [today, setToday] = useState("");
  const [ready, setReady] = useState(false);
  const [canPersist, setCanPersist] = useState(false);
  const [storageMessage, setStorageMessage] = useState("");
  const [records, setRecords] = useState<GymRecord[]>([]);
  const [goal, setGoal] = useState(300);
  const [draft, setDraft] = useState<GymRecordInput>(() => emptyGymRecordInput(""));
  const [errors, setErrors] = useState<GymRecordErrors>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState("");
  const [goalDraft, setGoalDraft] = useState("300");
  const [goalEditing, setGoalEditing] = useState(false);
  const [goalError, setGoalError] = useState("");
  const [timerBodyPart, setTimerBodyPart] = useState("");
  const [timerExercise, setTimerExercise] = useState("");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [clockNow, setClockNow] = useState(0);
  const [timerMessage, setTimerMessage] = useState("");
  const [bodyPartFilter, setBodyPartFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const formRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const currentDate = toISO(new Date());
    setToday(currentDate);
    setDraft(emptyGymRecordInput(currentDate));
    setGoalDraft("300");

    try {
      const raw = localStorage.getItem(GYM_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (!isGymStoredData(parsed)) throw new Error("Gym Mode data has an unsupported format.");
        setRecords(parsed.records);
        setGoal(parsed.goal);
        setGoalDraft(String(parsed.goal));
      }
      setCanPersist(true);
    } catch (error) {
      setStorageMessage(
        error instanceof Error && error.message.includes("unsupported format")
          ? "Gym Mode data could not be read because its format is invalid. Existing data was left untouched."
          : "Gym Mode data could not be loaded from this browser. Existing data was left untouched.",
      );
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !canPersist) return;
    const stored: GymStoredData = { version: 1, goal, records };
    try {
      localStorage.setItem(GYM_STORAGE_KEY, JSON.stringify(stored));
      setStorageMessage("");
    } catch {
      setCanPersist(false);
      setStorageMessage("Gym Mode changes could not be saved in this browser.");
    }
  }, [records, goal, ready, canPersist]);

  useEffect(() => {
    if (startedAt === null) return;
    const interval = window.setInterval(() => setClockNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [startedAt]);

  const timerRunning = startedAt !== null;
  const shownElapsed = timerRunning ? elapsedMs + Math.max(0, clockNow - startedAt) : elapsedMs;
  const stats = useMemo(
    () =>
      today
        ? gymWeekStats(records, today)
        : { total: 0, activeDays: 0, byBodyPart: [] as { bodyPart: string; minutes: number }[] },
    [records, today],
  );
  const inactiveDays = today ? gymInactiveDays(records, today) : null;
  const goalProgress = goal > 0 ? Math.min(100, Math.round((stats.total / goal) * 100)) : 0;
  const alertNamePrefix = userName.trim() ? `${userName.trim()}! ` : "";
  const bodyPartFilters = useMemo(
    () => [...new Set([...GYM_BODY_PARTS, ...records.map((record) => record.bodyPart)])].sort(),
    [records],
  );
  const rangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const sortedRecords = useMemo(
    () =>
      [...records].sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.createdAt - a.createdAt || b.id.localeCompare(a.id),
      ),
    [records],
  );
  const filteredRecords = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return sortedRecords.filter((record) => {
      if (bodyPartFilter && record.bodyPart !== bodyPartFilter) return false;
      if (dateFrom && record.date < dateFrom) return false;
      if (dateTo && record.date > dateTo) return false;
      if (
        query &&
        !`${record.bodyPart} ${record.exercise} ${record.date} ${record.dayOfWeek}`
          .toLocaleLowerCase()
          .includes(query)
      )
        return false;
      return true;
    });
  }, [sortedRecords, bodyPartFilter, dateFrom, dateTo, search]);

  const updateDraft = (key: keyof GymRecordInput, value: string) => {
    setDraft((current) => {
      if (key === "date") {
        return {
          ...current,
          date: value,
          dayOfWeek: weekdayForDate(value) || current.dayOfWeek,
        };
      }
      if (key === "bodyPart") {
        const nextExercises = exercisesForBodyPart(value);
        return {
          ...current,
          bodyPart: value,
          exercise:
            current.bodyPart === value || nextExercises.includes(current.exercise)
              ? current.exercise
              : "",
        };
      }
      return { ...current, [key]: value };
    });
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      if (key === "bodyPart") delete next.exercise;
      return next;
    });
  };

  const clearDraft = (date = today) => {
    setDraft(emptyGymRecordInput(date));
    setErrors({});
    setEditingId(null);
    setFormMessage("");
  };

  const finishTimer = () => {
    if (!timerBodyPart.trim() || !timerExercise.trim()) {
      setTimerMessage("Choose a body part and exercise before finishing your session.");
      return;
    }
    if (shownElapsed <= 0) {
      setTimerMessage("Start the timer before sending this session to your log.");
      return;
    }

    const currentDate = toISO(new Date());
    const minutes = Math.max(1, Math.round(shownElapsed / 60_000));
    setToday(currentDate);
    setDraft({
      ...emptyGymRecordInput(currentDate),
      bodyPart: timerBodyPart.trim(),
      exercise: timerExercise.trim(),
      minutes: String(minutes),
    });
    setErrors({});
    setEditingId(null);
    setFormMessage("Session details added below. Rate your energy and save the workout.");
    setTimerMessage("");
    setElapsedMs(0);
    setStartedAt(null);
    setClockNow(Date.now());
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const toggleTimer = () => {
    if (!timerRunning) {
      if (!timerBodyPart.trim() || !timerExercise.trim()) {
        setTimerMessage("Choose a body part and exercise to start your timer.");
        return;
      }
      const started = Date.now();
      setClockNow(started);
      setStartedAt(started);
      setTimerMessage("");
      return;
    }

    const stoppedAt = Date.now();
    setElapsedMs((current) => current + Math.max(0, stoppedAt - startedAt));
    setStartedAt(null);
    setClockNow(stoppedAt);
  };

  const resetTimer = () => {
    setStartedAt(null);
    setElapsedMs(0);
    setClockNow(0);
    setTimerMessage("");
  };

  const submitRecord = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateGymRecord(draft, today);
    if (!result.ok) {
      setErrors(result.errors);
      setFormMessage("");
      return;
    }

    const existing = editingId ? records.find((record) => record.id === editingId) : undefined;
    if (existing) {
      setRecords((current) =>
        current.map((record) =>
          record.id === existing.id ? { ...existing, ...result.value } : record,
        ),
      );
      setFormMessage("Workout updated.");
    } else {
      setRecords((current) => [
        ...current,
        { ...result.value, id: makeRecordId(), createdAt: Date.now() },
      ]);
      setFormMessage("Workout saved to Gym Mode.");
    }
    setErrors({});
    setEditingId(null);
    setDraft(emptyGymRecordInput(today));
  };

  const editRecord = (record: GymRecord) => {
    setDraft({
      date: record.date,
      dayOfWeek: record.dayOfWeek,
      bodyPart: record.bodyPart,
      exercise: record.exercise,
      minutes: String(record.minutes),
      energy: String(record.energy),
    });
    setEditingId(record.id);
    setErrors({});
    setFormMessage("");
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const deleteRecord = (id: string) => {
    setRecords((current) => current.filter((record) => record.id !== id));
    if (editingId === id) clearDraft();
  };

  const saveGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(goalDraft.trim());
    if (!/^\d+$/.test(goalDraft.trim()) || !Number.isSafeInteger(value) || value <= 0) {
      setGoalError("Enter a whole-minute goal greater than 0.");
      return;
    }
    setGoal(value);
    setGoalError("");
    setGoalEditing(false);
  };

  return (
    <main
      className={`gym-shell min-h-screen px-4 py-6 text-[#f4f2ee] transition-all duration-300 sm:px-6 sm:py-10 ${exiting ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"}`}
    >
      <div className="gym-shell__glow" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between gap-4 border-b border-white/10 pb-6 sm:mb-10">
          <div className="flex min-w-0 items-center gap-3">
            <span className="gym-mark flex size-12 shrink-0 items-center justify-center rounded-2xl">
              <Dumbbell className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-orange-300">
                FitStreak / Training
              </p>
              <h1
                aria-label={`Hello ${userName}, welcome to Gym Mode`}
                className="mt-1 font-display text-xl font-bold tracking-tight sm:text-3xl"
              >
                <span>Hello </span>
                <button
                  type="button"
                  title="Click to edit name"
                  onClick={onEditUserName}
                  className="user-name-trigger font-bold text-orange-200"
                >
                  {userName}
                </button>
                <span>, welcome to Gym Mode</span>
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            disabled={exiting}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 text-sm font-semibold text-white/85 transition hover:border-orange-400/50 hover:bg-orange-400/10 hover:text-white disabled:opacity-60"
          >
            <X className="size-4 sm:hidden" aria-hidden="true" />
            <span className="sm:hidden">Exit</span>
            <span className="hidden sm:inline">Back to Normal</span>
          </button>
        </header>

        {storageMessage && (
          <p role="alert" className="gym-alert gym-alert--warning mb-5">
            {storageMessage}
          </p>
        )}

        {!ready ? (
          <p className="gym-panel p-5 text-sm text-white/65">Loading Gym Mode data…</p>
        ) : (
          <>
            <section className="gym-panel mb-5 p-5 sm:p-7" aria-labelledby="gym-timer-title">
              <div className="mb-5 flex items-center gap-3">
                <span className="gym-panel-icon gym-panel-icon--cyan">
                  <TimerIcon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="gym-timer-title" className="font-display text-xl font-bold">
                    Time Tracker
                  </h2>
                  <p className="text-sm text-white/60">
                    Choose your workout, then focus on the session.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="gym-timer-body-part" className="gym-label">
                    Body Part
                  </label>
                  <EditableCombobox
                    id="gym-timer-body-part"
                    label="Body Part"
                    value={timerBodyPart}
                    options={GYM_BODY_PARTS}
                    onChange={(next) => {
                      setTimerBodyPart(next);
                      const nextExercises = exercisesForBodyPart(next);
                      setTimerExercise((current) =>
                        timerBodyPart === next || nextExercises.includes(current) ? current : "",
                      );
                      setTimerMessage("");
                    }}
                    maxLength={60}
                    placeholder="Choose or type a body part"
                  />
                </div>
                <div>
                  <label htmlFor="gym-timer-exercise" className="gym-label">
                    Exercise
                  </label>
                  <EditableCombobox
                    id="gym-timer-exercise"
                    label="Exercise"
                    value={timerExercise}
                    options={exercisesForBodyPart(timerBodyPart)}
                    onChange={(next) => {
                      setTimerExercise(next);
                      setTimerMessage("");
                    }}
                    maxLength={100}
                    placeholder="Choose or type an exercise"
                  />
                </div>
              </div>
              <div className="gym-timer-readout my-5 rounded-2xl px-4 py-5 text-center">
                <p
                  className="font-display text-5xl font-bold tabular-nums tracking-tight sm:text-6xl"
                  aria-label="Elapsed time"
                >
                  {formatElapsed(shownElapsed)}
                </p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
                  {timerRunning
                    ? "Session in progress"
                    : shownElapsed > 0
                      ? "Timer paused"
                      : "Ready when you are"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={toggleTimer}
                  className="gym-button gym-button--accent"
                >
                  {timerRunning ? (
                    <Pause className="size-4" aria-hidden="true" />
                  ) : (
                    <Play className="size-4" aria-hidden="true" />
                  )}
                  {timerRunning ? "Pause" : "Start"}
                </button>
                <button type="button" onClick={resetTimer} className="gym-button gym-button--quiet">
                  <RotateCcw className="size-4" aria-hidden="true" /> Reset
                </button>
                <button
                  type="button"
                  onClick={finishTimer}
                  disabled={shownElapsed <= 0}
                  className="gym-button gym-button--finish col-span-2 sm:col-span-1"
                >
                  <Save className="size-4" aria-hidden="true" /> Finish &amp; Log
                </button>
              </div>
              {timerMessage && (
                <p role="status" className="gym-inline-message mt-3">
                  {timerMessage}
                </p>
              )}
            </section>

            <section
              ref={formRef}
              className="gym-panel mb-7 scroll-mt-4 p-5 sm:p-7"
              aria-labelledby="gym-log-title"
            >
              <div className="mb-5 flex items-center gap-3">
                <span className="gym-panel-icon gym-panel-icon--amber">
                  <Activity className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="gym-log-title" className="font-display text-xl font-bold">
                    Log Activity
                  </h2>
                  <p className="text-sm text-white/60">Record your session and how it felt.</p>
                </div>
              </div>
              {formMessage && (
                <p role="status" className="gym-alert gym-alert--success mb-4">
                  {formMessage}
                </p>
              )}
              <form onSubmit={submitRecord} noValidate className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="gym-label">
                    Date
                    <input
                      type="date"
                      max={today}
                      value={draft.date}
                      onChange={(event) => updateDraft("date", event.target.value)}
                      className="gym-input mt-1"
                    />
                    {fieldError(errors, "date")}
                  </label>
                  <label className="gym-label">
                    Day of Week
                    <select
                      value={draft.dayOfWeek}
                      onChange={(event) => updateDraft("dayOfWeek", event.target.value)}
                      className="gym-input mt-1"
                    >
                      <option value="">Choose day</option>
                      {GYM_WEEKDAYS.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                    {fieldError(errors, "dayOfWeek")}
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="gym-log-body-part" className="gym-label">
                      Body Part
                    </label>
                    <EditableCombobox
                      id="gym-log-body-part"
                      label="Body Part"
                      value={draft.bodyPart}
                      options={GYM_BODY_PARTS}
                      onChange={(value) => updateDraft("bodyPart", value)}
                      maxLength={60}
                      placeholder="Choose or type a body part"
                    />
                    {fieldError(errors, "bodyPart")}
                  </div>
                  <div>
                    <label htmlFor="gym-log-exercise" className="gym-label">
                      Exercise
                    </label>
                    <EditableCombobox
                      id="gym-log-exercise"
                      label="Exercise"
                      value={draft.exercise}
                      options={exercisesForBodyPart(draft.bodyPart)}
                      onChange={(value) => updateDraft("exercise", value)}
                      maxLength={100}
                      placeholder="Choose or type an exercise"
                    />
                    {fieldError(errors, "exercise")}
                  </div>
                </div>
                <label className="gym-label block max-w-sm">
                  Minutes
                  <input
                    type="number"
                    min="0.1"
                    max="1440"
                    step="any"
                    inputMode="decimal"
                    value={draft.minutes}
                    onChange={(event) => updateDraft("minutes", event.target.value)}
                    className="gym-input mt-1"
                    placeholder="e.g. 45"
                  />
                  {fieldError(errors, "minutes")}
                </label>
                <fieldset>
                  <legend className="gym-label">Energy after</legend>
                  <div className="mt-2 grid max-w-sm grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        aria-label={`Energy ${rating}`}
                        aria-pressed={draft.energy === String(rating)}
                        onClick={() => updateDraft("energy", String(rating))}
                        className={`gym-energy-button ${draft.energy === String(rating) ? "is-selected" : ""}`}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-white/50">1 = drained · 5 = energised</p>
                  {fieldError(errors, "energy")}
                </fieldset>
                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <button type="submit" className="gym-button gym-button--accent flex-1">
                    <Save className="size-4" aria-hidden="true" />
                    {editingId ? "Save Changes" : "Save Activity"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => clearDraft()}
                      className="gym-button gym-button--quiet"
                    >
                      <X className="size-4" aria-hidden="true" /> Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="mb-7" aria-labelledby="gym-dashboard-title">
              <div className="mb-4 flex items-center gap-3">
                <span className="gym-panel-icon gym-panel-icon--violet">
                  <Target className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="gym-dashboard-title" className="font-display text-xl font-bold">
                    Dashboard &amp; History
                  </h2>
                  <p className="text-sm text-white/60">Your last 7 days of training.</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="gym-stat">
                  <p className="gym-stat__label">Active Minutes</p>
                  <p className="gym-stat__value">
                    {stats.total}
                    <span> min</span>
                  </p>
                  <p className="text-xs text-white/50">Last 7 days, including today</p>
                </div>
                <div className="gym-stat">
                  <p className="gym-stat__label">Active Days</p>
                  <p className="gym-stat__value">
                    {stats.activeDays}
                    <span> / 7</span>
                  </p>
                  <p className="text-xs text-white/50">Days with a saved workout</p>
                </div>
                <div className="gym-stat">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="gym-stat__label">Weekly Goal</p>
                    {!goalEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setGoalDraft(String(goal));
                          setGoalEditing(true);
                          setGoalError("");
                        }}
                        className="gym-text-button"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                  {goalEditing ? (
                    <form onSubmit={saveGoal} className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        inputMode="numeric"
                        aria-label="Weekly active minutes goal"
                        value={goalDraft}
                        onChange={(event) => setGoalDraft(event.target.value)}
                        className="gym-input min-w-0"
                      />
                      <button
                        type="submit"
                        className="gym-button gym-button--accent !min-h-11 !px-3"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <p className="gym-stat__value">
                      {goal}
                      <span> min</span>
                    </p>
                  )}
                  <div
                    className="gym-progress-track mt-3"
                    role="progressbar"
                    aria-valuenow={goalProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Gym weekly goal progress"
                  >
                    <div className="gym-progress-fill" style={{ width: `${goalProgress}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-white/55">{goalProgress}% of goal</p>
                  {goalError && (
                    <p role="alert" className="mt-1 text-xs text-rose-300">
                      {goalError}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(15rem,0.65fr)]">
                <section className="gym-panel p-4 sm:p-5" aria-labelledby="gym-chart-title">
                  <h3 id="gym-chart-title" className="mb-3 text-sm font-bold">
                    Minutes by Body Part
                  </h3>
                  {stats.byBodyPart.length > 0 ? (
                    <div className="gym-chart-scroll max-h-80 overflow-y-auto">
                      <div style={{ height: Math.max(200, stats.byBodyPart.length * 42) }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={stats.byBodyPart}
                            layout="vertical"
                            margin={{ left: 0, right: 12, top: 4, bottom: 4 }}
                          >
                            <CartesianGrid stroke="rgba(255,255,255,0.07)" horizontal={false} />
                            <XAxis
                              type="number"
                              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
                              allowDecimals={false}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis
                              type="category"
                              dataKey="bodyPart"
                              width={125}
                              tick={{ fill: "rgba(255,255,255,0.75)", fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              cursor={{ fill: "rgba(255,255,255,0.04)" }}
                              contentStyle={{
                                background: "#151a20",
                                border: "1px solid rgba(98,221,255,0.25)",
                                borderRadius: 12,
                                color: "#fff",
                                fontSize: 12,
                              }}
                              formatter={(value) => [`${value} min`, "Active time"]}
                            />
                            <Bar dataKey="minutes" radius={[0, 7, 7, 0]} maxBarSize={24}>
                              {stats.byBodyPart.map((item, index) => (
                                <Cell
                                  key={item.bodyPart}
                                  fill={BODY_PART_COLORS[index % BODY_PART_COLORS.length]}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <p className="py-8 text-center text-sm text-white/50">
                      Log a workout to see your training breakdown.
                    </p>
                  )}
                </section>
                <section
                  className="gym-panel space-y-3 p-4 sm:p-5"
                  aria-label="Smart Gym Mode alerts"
                >
                  <h3 className="text-sm font-bold">Smart Alerts</h3>
                  <p
                    role="status"
                    className={`gym-alert ${inactiveDays === null || inactiveDays >= 3 ? "gym-alert--warning" : "gym-alert--neutral"}`}
                  >
                    {inactiveDays === null
                      ? `${alertNamePrefix}No Gym Mode workouts yet. Start your first session today.`
                      : inactiveDays >= 3
                        ? `${alertNamePrefix}No gym activity logged for ${inactiveDays} days. Time to move!`
                        : inactiveDays === 0
                          ? `${alertNamePrefix}You trained today. Keep listening to your body and recover well.`
                          : `${alertNamePrefix}Your last workout was ${inactiveDays} ${inactiveDays === 1 ? "day" : "days"} ago.`}
                  </p>
                  <p
                    role="status"
                    className={`gym-alert ${stats.total >= goal ? "gym-alert--success" : "gym-alert--neutral"}`}
                  >
                    {stats.total >= goal
                      ? `${alertNamePrefix}Weekly goal reached: ${stats.total} of ${goal} minutes. Nice work!`
                      : `${alertNamePrefix}You're ${goal - stats.total} minutes short of this week's goal.`}
                  </p>
                </section>
              </div>
            </section>

            <section className="gym-panel p-5 sm:p-7" aria-labelledby="gym-history-title">
              <div className="mb-4 flex items-center gap-3">
                <span className="gym-panel-icon gym-panel-icon--amber">
                  <CalendarDays className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="gym-history-title" className="font-display text-xl font-bold">
                    Saved History
                  </h2>
                  <p className="text-sm text-white/60">
                    {records.length} {records.length === 1 ? "workout" : "workouts"} saved on this
                    device.
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="gym-label sm:col-span-2">
                  Search workouts
                  <span className="relative mt-1 block">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40"
                      aria-hidden="true"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      className="gym-input pl-9"
                      placeholder="Search body part or exercise"
                    />
                  </span>
                </label>
                <label className="gym-label">
                  Body Part
                  <select
                    value={bodyPartFilter}
                    onChange={(event) => setBodyPartFilter(event.target.value)}
                    className="gym-input mt-1"
                  >
                    <option value="">All body parts</option>
                    {bodyPartFilters.map((part) => (
                      <option key={part} value={part}>
                        {part}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="gym-label">
                    From
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(event) => setDateFrom(event.target.value)}
                      className="gym-input mt-1 px-2"
                    />
                  </label>
                  <label className="gym-label">
                    To
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(event) => setDateTo(event.target.value)}
                      className="gym-input mt-1 px-2"
                    />
                  </label>
                </div>
              </div>
              {rangeInvalid && (
                <p role="alert" className="mt-2 text-xs text-rose-300">
                  The start date must be on or before the end date.
                </p>
              )}

              <div className="mt-5 space-y-3">
                {filteredRecords.length > 0 ? (
                  filteredRecords.map((record) => (
                    <article
                      key={record.id}
                      className="gym-history-row flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-white">{record.exercise}</h3>
                          <span className="gym-category-pill">{record.bodyPart}</span>
                        </div>
                        <p className="mt-1 text-sm text-white/60">
                          {record.dayOfWeek}, {formatDate(record.date)} · {record.minutes} min ·
                          Energy {record.energy}/5
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => editRecord(record)}
                          className="gym-icon-button"
                          aria-label={`Edit ${record.exercise}`}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRecord(record.id)}
                          className="gym-icon-button gym-icon-button--danger"
                          aria-label={`Delete ${record.exercise}`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/55">
                    {records.length
                      ? "No workouts match these filters."
                      : "No workouts saved yet. Your Gym Mode history will appear here."}
                  </p>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
