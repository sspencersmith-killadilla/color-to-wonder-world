import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { cleanupDue, localParts } from "./local-time";
import { outlineNeedsReview, shouldAutoApprove } from "./outline-match";
import { parseWorldAreas } from "./world-areas";

const BUCKET = "cutouts";

export async function verifyPin(pin: string): Promise<boolean> {
  const expected = process.env["STAFF_PIN"];
  if (!expected) return false;
  const { createHash, timingSafeEqual } = await import("node:crypto");
  const d = (v: string) => createHash("sha256").update(v, "utf8").digest();
  const ok = timingSafeEqual(d(pin), d(expected));
  if (!ok) await new Promise((r) => setTimeout(r, 600));
  return ok;
}

export async function requireStaff(pin: string) {
  if (!(await verifyPin(pin))) throw new Error("Wrong PIN");
}

export async function getSettings() {
  const { data, error } = await supabaseAdmin.from("world_settings").select("*").eq("id", 1).single();
  if (error) throw new Error(error.message);
  return data;
}

export async function signUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(paths, 60 * 60 * 18);
  if (error) throw new Error(error.message);
  const out: Record<string, string> = {};
  for (const d of data) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}

export async function insertScan(characterId: string, firstName: string | null, png: Uint8Array, screenId = "main", outlineScore?: number, reviewReason?: string) {
  const settings = await getSettings();
  const path = `${crypto.randomUUID()}.png`;
  const up = await supabaseAdmin.storage.from(BUCKET).upload(path, png, { contentType: "image/png" });
  if (up.error) throw new Error(up.error.message);
  const approved = shouldAutoApprove(settings.approval_mode, outlineScore, !!reviewReason);
  const { data: row, error } = await supabaseAdmin.from("scans").insert({
    character_id: characterId,
    first_name: firstName,
    image_path: path,
    screen_id: screenId,
    status: approved ? "approved" : "pending",
    approved_at: approved ? new Date().toISOString() : null,
    outline_score: outlineScore ?? null,
    review_reason: reviewReason ?? (outlineNeedsReview(outlineScore) ? "outline-mismatch" : null),
  }).select("id").single();
  if (error) {
    await supabaseAdmin.storage.from(BUCKET).remove([path]);
    throw new Error(error.message);
  }
  const { date } = localParts(settings.timezone);
  const count = settings.scans_today_date === date ? settings.scans_today + 1 : 1;
  await supabaseAdmin.from("world_settings").update({ scans_today: count, scans_today_date: date }).eq("id", 1);
  return { approved, id: row.id };
}

export async function listScreens() {
  const { data, error } = await supabaseAdmin.from("screens").select("id,label,theme,show_samples").eq("active", true).order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.id, label: r.label, theme: r.theme, showSamples: r.show_samples }));
}

/** The requested screen, falling back to the main screen when it's missing or removed. */
export async function getScreen(id: string | undefined) {
  const all = await listScreens();
  return all.find((s) => s.id === id) ?? all.find((s) => s.id === "main") ?? { id: "main", label: "Main screen", theme: "storybook", showSamples: true };
}

/** minutes 0 = no time limit. */
export function lifetimeCutoff(minutes: number, now = Date.now()) {
  if (minutes <= 0) return "1970-01-01T00:00:00.000Z";
  return new Date(now - minutes * 60_000).toISOString();
}

export async function deleteScans(ids: string[] | "all") {
  const q = supabaseAdmin.from("scans").select("id,image_path");
  const { data, error } = ids === "all" ? await q : await q.in("id", ids);
  if (error) throw new Error(error.message);
  const paths = data.map((r) => r.image_path);
  for (let i = 0; i < paths.length; i += 100) {
    await supabaseAdmin.storage.from(BUCKET).remove(paths.slice(i, i + 100));
  }
  const delIds = data.map((r) => r.id);
  for (let i = 0; i < delIds.length; i += 200) {
    const r = await supabaseAdmin.from("scans").delete().in("id", delIds.slice(i, i + 200));
    if (r.error) throw new Error(r.error.message);
  }
  return delIds.length;
}

/** Nightly privacy cleanup; safe to call often. */
export async function runCleanupIfDue() {
  const s = await getSettings();
  const { date, hm } = localParts(s.timezone);
  if (!cleanupDue(hm, date, s.cleanup_time, s.last_cleanup_date)) return { ran: false };
  const removed = await deleteScans("all");
  await supabaseAdmin.from("world_settings").update({ last_cleanup_date: date }).eq("id", 1);
  return { ran: true, removed };
}

export async function listCustomCharacters() {
  const { data, error } = await supabaseAdmin.from("custom_characters")
    .select("id,label,zone,motion,size,art_data").eq("active", true).order("created_at", { ascending: true }).limit(60);
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.id, label: r.label, zone: r.zone, motion: r.motion, size: r.size, artData: r.art_data }));
}

export async function customCharacterExists(id: string) {
  const { data, error } = await supabaseAdmin.from("custom_characters").select("id").eq("id", id).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data !== null;
}

export async function listCustomWorlds() {
  const { data, error } = await supabaseAdmin.from("custom_worlds")
    .select("id,label,base_theme,areas").eq("active", true).order("created_at", { ascending: true }).limit(40);
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.id, label: r.label, baseTheme: r.base_theme, areas: parseWorldAreas(r.areas) }));
}

export async function getCustomWorldImage(id: string) {
  const { data, error } = await supabaseAdmin.from("custom_worlds").select("image_data").eq("id", id).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data?.image_data ?? null;
}

/** Take-home keepsake: the cutout for one scan, while it still exists (deleted at nightly cleanup). */
export async function getKeepsakeScan(id: string) {
  const { data, error } = await supabaseAdmin.from("scans").select("character_id,first_name,image_path").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const urls = await signUrls([data.image_path]);
  return { characterId: data.character_id, name: data.first_name, url: urls[data.image_path] ?? "" };
}
