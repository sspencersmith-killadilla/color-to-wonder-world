import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { localParts } from "./local-time";
import type { Report, StatDelta } from "./reports";

type Bucket = { city: string; timezone: string; at?: Date; characterId: string; screenId: string; theme: string | null | undefined };

/** Adds to a library's anonymous tallies. Never throws: a counting problem must not lose a drawing. */
export async function bumpStats(b: Bucket, delta: StatDelta) {
  try {
    const { date, hm } = localParts(b.timezone, b.at ?? new Date());
    const { error } = await supabaseAdmin.rpc("bump_scan_stats", {
      p_city: b.city, p_day: date, p_hour: Number(hm.slice(0, 2)), p_character: b.characterId,
      p_screen: b.screenId, p_theme: b.theme || "unknown", p_delta: delta,
    });
    if (error) console.error("Report tally failed:", error.message);
  } catch (e) {
    console.error("Report tally failed:", e instanceof Error ? e.message : e);
  }
}

const n = z.coerce.number().catch(0);
const totals = z.object({
  submitted: n, auto_approved: n, held_approval: n, held_low_match: n, held_wrong_sheet: n, held_not_sheet: n,
  staff_approved: n, rejected: n, removed: n, named: n, qr_launch: n, keepsake_opens: n,
  score_sum: n, score_count: n, wait_seconds: n, wait_count: n,
});
const reportSchema = z.object({
  totals,
  by_day: z.array(z.object({ day: z.string(), submitted: n, auto_approved: n, held: n, staff_approved: n, rejected: n, removed: n, named: n, qr_launch: n, keepsake_opens: n })),
  by_hour: z.array(z.object({ hour: n, submitted: n })),
  by_weekday: z.array(z.object({ weekday: n, submitted: n, days: n })),
  by_character: z.array(z.object({ id: z.string(), submitted: n, auto_approved: n, held: n, rejected: n, score_sum: n, score_count: n })),
  by_screen: z.array(z.object({ id: z.string(), submitted: n })),
  by_theme: z.array(z.object({ id: z.string(), submitted: n })),
});

/** One library's totals for a date range, added up in the database. */
export async function loadReport(city: string, from: string, to: string): Promise<Report> {
  const { data, error } = await supabaseAdmin.rpc("scan_stats_report", { p_city: city, p_from: from, p_to: to });
  if (error) throw new Error(error.message);
  return reportSchema.parse(data);
}

/** Owner page: drawings scanned per library since a date. */
export async function cityTotals(cities: string[], from: string): Promise<Record<string, number>> {
  if (cities.length === 0) return {};
  const { data, error } = await supabaseAdmin.rpc("scan_stats_city_totals", { p_cities: cities, p_from: from });
  if (error) throw new Error(error.message);
  const out: Record<string, number> = {};
  for (const r of data ?? []) out[r.city_id] = Number(r.submitted);
  return out;
}

export async function deleteCityStats(city: string) {
  const { error } = await supabaseAdmin.from("scan_stats").delete().eq("city_id", city);
  if (error) throw new Error(error.message);
}
