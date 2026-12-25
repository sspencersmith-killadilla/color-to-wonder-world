import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Download, Printer, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { getReport } from "@/lib/world.functions";
import {
  HOLD_KEYS, HOLD_LABELS, type ReportPreset, dailyCsv, daySpan, heldTotal, percentChange, share, sheetsCsv, timeline,
} from "@/lib/reports";

const PRESETS: { id: ReportPreset; label: string }[] = [
  { id: "today", label: "Today" }, { id: "7d", label: "7 days" }, { id: "30d", label: "30 days" }, { id: "year", label: "This year" },
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const chartConfig = { submitted: { label: "Drawings", color: "var(--chart-1)" } } satisfies ChartConfig;

const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;
const niceDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
function waitLabel(seconds: number) {
  if (seconds < 90) return `${Math.round(seconds)} sec`;
  if (seconds < 5400) return `${Math.round(seconds / 60)} min`;
  return `${(seconds / 3600).toFixed(1)} hr`;
}
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

type Props = { pin: string; libraryName: string; sheetLabel: (id: string) => string; screenLabel: (id: string) => string; worldLabel: (id: string) => string };

export function ReportsPanel({ pin, libraryName, sheetLabel, screenLabel, worldLabel }: Props) {
  const fetchReport = useServerFn(getReport);
  const [preset, setPreset] = useState<ReportPreset | null>("30d");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [draft, setDraft] = useState({ from: "", to: "" });
  const q = useQuery({
    queryKey: ["staff", pin, "report", preset ?? `${custom.from}:${custom.to}`],
    queryFn: () => fetchReport({ data: { pin, ...(preset ? { preset } : custom) } }),
    placeholderData: (prev) => prev,
    retry: false,
  });

  const controls = (
    <section className="grid gap-4 rounded-[2rem] bg-card p-6 shadow-pop print:hidden">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Report period">
        {PRESETS.map((p) => (
          <Button key={p.id} size="lg" variant={preset === p.id ? "default" : "outline"} className="min-h-12" aria-pressed={preset === p.id} onClick={() => setPreset(p.id)}>{p.label}</Button>
        ))}
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => { e.preventDefault(); if (draft.from && draft.to) { setCustom(draft); setPreset(null); } }}
      >
        <label className="grid gap-1 text-sm text-muted-foreground">From
          <Input type="date" value={draft.from} max={q.data?.today} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} className="h-12 w-44 text-base text-foreground" />
        </label>
        <label className="grid gap-1 text-sm text-muted-foreground">To
          <Input type="date" value={draft.to} max={q.data?.today} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} className="h-12 w-44 text-base text-foreground" />
        </label>
        <Button type="submit" size="lg" variant={preset === null ? "default" : "outline"} className="min-h-12" disabled={!draft.from || !draft.to}>Show these dates</Button>
      </form>
    </section>
  );

  if (q.isPending) return <>{controls}<p className="text-center text-lg text-muted-foreground">Loading the numbers…</p></>;
  if (q.isError || !q.data) return <>{controls}<p className="text-center text-lg" role="alert">Couldn't load the report. <Button variant="link" onClick={() => void q.refetch()}>Retry</Button></p></>;

  const { report, previousTotals: prev, from, to } = q.data;
  const t = report.totals;
  const held = heldTotal(t);
  const days = daySpan(from, to);
  const change = percentChange(t.submitted, prev.submitted);
  const series = timeline(report.by_day, from, to);
  const hours = report.by_hour.filter((h) => h.submitted > 0).map((h) => h.hour);
  const firstHour = hours.length ? Math.min(...hours) : 9;
  const lastHour = hours.length ? Math.max(...hours) : 17;
  const hourSeries = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => {
    const hour = firstHour + i;
    return { label: hourLabel(hour), submitted: report.by_hour.find((h) => h.hour === hour)?.submitted ?? 0 };
  });
  const weekSeries = WEEKDAYS.map((label, i) => ({ label, submitted: report.by_weekday.find((w) => w.weekday === i)?.submitted ?? 0 }));
  const busiestDay = report.by_day.reduce<{ day: string; submitted: number } | null>((best, d) => (!best || d.submitted > best.submitted ? d : best), null);
  const undecided = Math.max(0, held - t.staff_approved - t.rejected);
  const picked = Math.max(0, t.submitted - t.qr_launch);
  const period = from === to ? niceDate(from) : `${niceDate(from)} – ${niceDate(to)}`;
  const fileStem = `storyworld-${from}-to-${to}`;

  return (
    <>
      {controls}
      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Report · {period}</h2>
            <p className="mt-1 text-muted-foreground">{libraryName}</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="outline" size="lg" className="min-h-12" onClick={() => download(`${fileStem}-daily.csv`, dailyCsv(report, from, to))}><Download /> Daily numbers (CSV)</Button>
            <Button variant="outline" size="lg" className="min-h-12" onClick={() => download(`${fileStem}-sheets.csv`, sheetsCsv(report, sheetLabel))}><Download /> Sheets (CSV)</Button>
            <Button variant="outline" size="lg" className="min-h-12" onClick={() => window.print()}><Printer /> Print</Button>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Figure label="Drawings scanned" value={t.submitted.toLocaleString()}
            note={change === null ? `No earlier numbers to compare (previous ${days === 1 ? "day" : `${days} days`}: ${prev.submitted})` : `${change > 0 ? "▲" : change < 0 ? "▼" : "■"} ${Math.abs(change)}% vs the previous ${days === 1 ? "day" : `${days} days`} (${prev.submitted})`} />
          <Figure label="Went straight to the TV" value={t.auto_approved.toLocaleString()} note={`${share(t.auto_approved, t.submitted)}% of drawings`} />
          <Figure label="Held for staff" value={held.toLocaleString()} note={`${share(held, t.submitted)}% of drawings`} />
          <Figure label="Approved by staff" value={t.staff_approved.toLocaleString()} note={t.wait_count > 0 ? `Typical wait ${waitLabel(t.wait_seconds / t.wait_count)}` : "No waits recorded"} />
          <Figure label="Rejected by staff" value={t.rejected.toLocaleString()} note={`${undecided} left undecided · ${t.removed} removed from the TV`} />
          <Figure label="Busiest day" value={busiestDay && busiestDay.submitted > 0 ? niceDate(busiestDay.day) : "—"} note={busiestDay && busiestDay.submitted > 0 ? `${busiestDay.submitted} drawings · average ${(t.submitted / days).toFixed(1)} a day` : "Nothing recorded yet"} small />
        </div>
        {t.submitted === 0 && (
          <p className="mt-5 rounded-2xl bg-muted p-4 text-muted-foreground">No drawings were recorded in this period. Counting began the day Reports was switched on, so earlier days stay empty.</p>
        )}
      </section>

      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <h2 className="text-2xl font-bold">{days > 92 ? "Drawings each month" : "Drawings each day"}</h2>
        <Chart data={series} labelKey="label" />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[2rem] bg-card p-6 shadow-pop">
          <h2 className="text-2xl font-bold">Busiest hours</h2>
          <p className="text-sm text-muted-foreground">Library time</p>
          <Chart data={hourSeries} labelKey="label" />
        </section>
        <section className="rounded-[2rem] bg-card p-6 shadow-pop">
          <h2 className="text-2xl font-bold">Busiest days of the week</h2>
          <p className="text-sm text-muted-foreground">Total drawings on each weekday</p>
          <Chart data={weekSeries} labelKey="label" />
        </section>
      </div>

      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <h2 className="text-2xl font-bold">Coloring sheets</h2>
        <p className="text-sm text-muted-foreground">Most scanned first, with the average outline match and how many were held.</p>
        <Bars empty="No sheets scanned in this period." rows={report.by_character.map((s) => ({
          id: s.id, label: sheetLabel(s.id), value: s.submitted,
          note: [s.score_count > 0 ? `${Math.round((s.score_sum / s.score_count) * 100)}% average match` : null, `${s.held} held`, s.rejected > 0 ? `${s.rejected} rejected` : null].filter(Boolean).join(" · "),
        }))} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[2rem] bg-card p-6 shadow-pop">
          <h2 className="text-2xl font-bold">By screen</h2>
          <Bars empty="Nothing yet." rows={report.by_screen.map((s) => ({ id: s.id, label: screenLabel(s.id), value: s.submitted }))} />
        </section>
        <section className="rounded-[2rem] bg-card p-6 shadow-pop">
          <h2 className="text-2xl font-bold">By world</h2>
          <p className="text-sm text-muted-foreground">The world the screen was showing when each drawing was sent.</p>
          <Bars empty="Nothing yet." rows={report.by_theme.map((s) => ({ id: s.id, label: worldLabel(s.id), value: s.submitted }))} />
        </section>
        <section className="rounded-[2rem] bg-card p-6 shadow-pop">
          <h2 className="text-2xl font-bold">Why drawings were held</h2>
          <Bars empty="Nothing was held." rows={HOLD_KEYS.map((k) => ({ id: k, label: HOLD_LABELS[k], value: t[k] })).filter((r) => r.value > 0)} />
        </section>
        <section className="rounded-[2rem] bg-card p-6 shadow-pop">
          <h2 className="text-2xl font-bold">How families took part</h2>
          <Bars empty="Nothing yet." rows={t.submitted === 0 ? [] : [
            { id: "qr", label: "Started from the QR code on a sheet", value: t.qr_launch },
            { id: "picked", label: "Picked the sheet on the scanner", value: picked },
            { id: "named", label: "Added a first name", value: t.named },
            { id: "keepsake", label: "Keepsake page opens", value: t.keepsake_opens },
          ]} />
        </section>
      </div>

      <p className="flex items-start gap-3 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>These are counts only, for this library. No drawings, names, photos or anything about a person is kept — pictures and names are still deleted every night.</span>
      </p>
    </>
  );
}

function Figure({ label, value, note, small }: { label: string; value: string; note: string; small?: boolean }) {
  return (
    <div className="rounded-2xl bg-muted p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`font-display font-bold text-primary ${small ? "text-2xl leading-[3rem]" : "text-5xl"}`}>{value}</p>
      <p className="text-sm text-muted-foreground">{note}</p>
    </div>
  );
}

function Chart({ data, labelKey }: { data: { label: string; submitted: number }[]; labelKey: "label" }) {
  return (
    <ChartContainer config={chartConfig} className="mt-4 aspect-auto h-64 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="submitted" fill="var(--color-submitted)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}

function Bars({ rows, empty }: { rows: { id: string; label: string; value: number; note?: string }[]; empty: string }) {
  if (rows.length === 0) return <p className="mt-3 text-muted-foreground">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="mt-4 grid gap-3">
      {rows.map((r) => (
        <li key={r.id}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
            <span className="min-w-0 truncate font-semibold">{r.label}</span>
            <span className="font-display text-xl text-primary">{r.value.toLocaleString()}</span>
          </div>
          <div className="mt-1 h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          {r.note && <p className="mt-1 text-sm text-muted-foreground">{r.note}</p>}
        </li>
      ))}
    </ul>
  );
}
