import { useState } from "react";
import { ACTIVITIES, type Log } from "@/lib/fitstreak";
import { LogForm } from "./LogForm";

const input = "rounded-xl border border-input bg-background px-3 py-2 text-sm";

export function History({ logs, today, onUpdate, onDelete }: { logs: Log[]; today: string; onUpdate: (id: string, v: Omit<Log, "id">) => void; onDelete: (id: string) => void }) {
  const [cat, setCat] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  const term = q.trim().toLowerCase();
  const list = logs
    .filter((l) => (!cat || l.activity === cat) && (!from || l.date >= from) && (!to || l.date <= to))
    .filter((l) => !term || l.note.toLowerCase().includes(term) || l.activity.toLowerCase().includes(term))
    .toSorted((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <input aria-label="Search logs" placeholder="Search notes or activity…" value={q} onChange={(e) => setQ(e.target.value)} className={`${input} col-span-2`} />
        <select aria-label="Filter by activity" value={cat} onChange={(e) => setCat(e.target.value)} className={`${input} col-span-2`}>
          <option value="">All activities</option>
          {ACTIVITIES.map((a) => <option key={a}>{a}</option>)}
        </select>
        <div className="col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-foreground">
            From
            <input aria-label="From date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${input} mt-1 min-h-12 w-full text-base sm:min-h-10 sm:text-sm`} />
          </label>
          <label className="block text-xs font-semibold text-foreground">
            To
            <input aria-label="To date" type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${input} mt-1 min-h-12 w-full text-base sm:min-h-10 sm:text-sm`} />
          </label>
        </div>
      </div>
      {from && to && from > to && <p className="text-xs text-destructive">"From" date is after "To" date.</p>}
      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No logs match.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((l) => (
            <li key={l.id} className="rounded-2xl border border-border bg-card p-4">
              {editId === l.id ? (
                <LogForm today={today} initial={l} onSave={(v) => { onUpdate(l.id, v); setEditId(null); }} onCancel={() => setEditId(null)} />
              ) : (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{l.activity} · {l.minutes} min {l.sample && <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">sample</span>}</p>
                    <p className="text-xs text-muted-foreground">{new Date(`${l.date}T00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · Energy {"⚡".repeat(l.energy)}</p>
                    {l.note && <p className="mt-1 truncate text-sm">{l.note}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <button onClick={() => setEditId(l.id)} className="rounded-lg border border-input px-3 py-1 text-xs font-medium hover:bg-accent">Edit</button>
                    <button onClick={() => { if (confirm("Delete this log?")) onDelete(l.id); }} className="rounded-lg px-3 py-1 text-xs font-medium text-destructive hover:bg-destructive/10">Delete</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
