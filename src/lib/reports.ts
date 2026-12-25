// Anonymous tallies for the staff Reports tab: counts only, never drawings, names or people.
import { NOT_A_SHEET_REASON } from "./outline-match";

export const REPORT_PRESETS = ["today", "7d", "30d", "year"] as const;
export type ReportPreset = (typeof REPORT_PRESETS)[number];
export const MAX_REPORT_DAYS = 800;
export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const HOLD_KEYS = ["held_approval", "held_low_match", "held_wrong_sheet", "held_not_sheet"] as const;
export type HoldKey = (typeof HOLD_KEYS)[number];
export const HOLD_LABELS: Record<HoldKey, string> = {
  held_approval: "Approval mode was on",
  held_low_match: "Outline match was too low",
  held_wrong_sheet: "Looked like a different sheet",
  held_not_sheet: "Didn't look like a coloring sheet",
};

export type ReportTotals = {
  submitted: number; auto_approved: number; held_approval: number; held_low_match: number; held_wrong_sheet: number; held_not_sheet: number;
  staff_approved: number; rejected: number; removed: number; named: number; qr_launch: number; keepsake_opens: number;
  score_sum: number; score_count: number; wait_seconds: number; wait_count: number;
};
export type StatDelta = Partial<ReportTotals>;
export type ReportDay = { day: string; submitted: number; auto_approved: number; held: number; staff_approved: number; rejected: number; removed: number; named: number; qr_launch: number; keepsake_opens: number };
export type ReportSheet = { id: string; submitted: number; auto_approved: number; held: number; rejected: number; score_sum: number; score_count: number };
export type Report = {
  totals: ReportTotals;
  by_day: ReportDay[];
  by_hour: { hour: number; submitted: number }[];
  by_weekday: { weekday: number; submitted: number; days: number }[];
  by_character: ReportSheet[];
  by_screen: { id: string; submitted: number }[];
  by_theme: { id: string; submitted: number }[];
};

/** Why a new drawing is waiting for staff; null when it went straight to the TV. */
export function holdKey(approved: boolean, reviewReason: string | null | undefined): HoldKey | null {
  if (approved) return null;
  if (!reviewReason) return "held_approval";
  if (reviewReason === "outline-mismatch") return "held_low_match";
  if (reviewReason.startsWith(NOT_A_SHEET_REASON)) return "held_not_sheet";
  return "held_wrong_sheet";
}

export const heldTotal = (t: ReportTotals) => t.held_approval + t.held_low_match + t.held_wrong_sheet + t.held_not_sheet;

const toUtc = (iso: string) => new Date(`${iso}T00:00:00Z`);
export function addDays(iso: string, days: number): string {
  const d = toUtc(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
/** Inclusive number of days from one date to another. */
export const daySpan = (from: string, to: string) => Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000) + 1;

export function presetRange(preset: ReportPreset, today: string): { from: string; to: string } {
  if (preset === "today") return { from: today, to: today };
  if (preset === "7d") return { from: addDays(today, -6), to: today };
  if (preset === "30d") return { from: addDays(today, -29), to: today };
  return { from: `${today.slice(0, 4)}-01-01`, to: today };
}

/** Custom dates: swapped if reversed, never in the future, at most MAX_REPORT_DAYS long. */
export function clampRange(from: string, to: string, today: string): { from: string; to: string } {
  let a = from <= to ? from : to;
  let b = from <= to ? to : from;
  if (b > today) b = today;
  if (a > b) a = b;
  if (daySpan(a, b) > MAX_REPORT_DAYS) a = addDays(b, -(MAX_REPORT_DAYS - 1));
  return { from: a, to: b };
}

/** The same number of days immediately before a range. */
export function previousRange(from: string, to: string): { from: string; to: string } {
  const n = daySpan(from, to);
  return { from: addDays(from, -n), to: addDays(from, -1) };
}

/** Whole-percent change, or null when there is nothing earlier to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export const share = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** One bar per day; long ranges are grouped by month so the chart stays readable. */
export function timeline(days: ReportDay[], from: string, to: string): { key: string; label: string; submitted: number }[] {
  const byDay = new Map(days.map((d) => [d.day, d.submitted]));
  const monthly = daySpan(from, to) > 92;
  const out = new Map<string, number>();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const key = monthly ? d.slice(0, 7) : d;
    out.set(key, (out.get(key) ?? 0) + (byDay.get(d) ?? 0));
  }
  return [...out].map(([key, submitted]) => {
    const date = toUtc(monthly ? `${key}-01` : key);
    const label = date.toLocaleDateString("en-US", monthly ? { month: "short", year: "2-digit", timeZone: "UTC" } : { month: "short", day: "numeric", timeZone: "UTC" });
    return { key, label, submitted };
  });
}

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` : s;
};
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";

export function dailyCsv(report: Report, from: string, to: string): string {
  const byDay = new Map(report.by_day.map((d) => [d.day, d]));
  const rows: (string | number)[][] = [["Date", "Drawings scanned", "Went straight to the TV", "Held for staff", "Approved by staff", "Rejected by staff", "Removed from the TV", "Included a first name", "Started from a sheet QR code", "Keepsake page opens"]];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const r = byDay.get(d);
    rows.push([d, r?.submitted ?? 0, r?.auto_approved ?? 0, r?.held ?? 0, r?.staff_approved ?? 0, r?.rejected ?? 0, r?.removed ?? 0, r?.named ?? 0, r?.qr_launch ?? 0, r?.keepsake_opens ?? 0]);
  }
  return csv(rows);
}

export function sheetsCsv(report: Report, label: (id: string) => string): string {
  const rows: (string | number)[][] = [["Coloring sheet", "Drawings scanned", "Went straight to the TV", "Held for staff", "Rejected by staff", "Average outline match %"]];
  for (const s of report.by_character) rows.push([label(s.id), s.submitted, s.auto_approved, s.held, s.rejected, s.score_count > 0 ? Math.round((s.score_sum / s.score_count) * 100) : ""]);
  return csv(rows);
}
