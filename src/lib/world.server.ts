import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { cleanupDue, localParts } from "./local-time";
import { outlineNeedsReview, shouldAutoApprove } from "./outline-match";
import { parseWorldAreas } from "./world-areas";
import { splitCredential } from "./cities";
import { bumpStats } from "./reports.server";
import { holdKey } from "./reports";

const BUCKET = "cutouts";
export const MAIN_CITY = "main";

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function hashPin(pin: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100_000 }, key, 256);
  return hex(bits);
}

function sameText(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/** Checks a staff credential ("pin" for the main city, "city:pin" for others); returns the city id or null. */
export async function verifyPin(credential: string): Promise<string | null> {
  const { city, pin } = splitCredential(credential);
  let ok = false;
  if (city === MAIN_CITY) {
    const expected = process.env["STAFF_PIN"];
    if (expected) {
      const [a, b] = await Promise.all([hashPin(pin, "main"), hashPin(expected, "main")]);
      ok = sameText(a, b);
    }
  } else {
    const { data } = await supabaseAdmin.from("cities").select("pin_hash,pin_salt").eq("id", city).eq("active", true).maybeSingle();
    if (data?.pin_hash && data.pin_salt) ok = sameText(await hashPin(pin, data.pin_salt), data.pin_hash);
  }
  if (!ok) await new Promise((r) => setTimeout(r, 600));
  return ok ? city : null;
}

/** Throws unless the credential is valid; returns the staff member's city. */
export async function requireStaff(credential: string): Promise<string> {
  const city = await verifyPin(credential);
  if (!city) throw new Error("Wrong PIN");
  return city;
}

export async function getSettings(city = MAIN_CITY) {
  const { data, error } = await supabaseAdmin.from("world_settings").select("*").eq("city_id", city).single();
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

export async function insertScan(city: string, characterId: string, firstName: string | null, png: Uint8Array, screenId = "main", outlineScore?: number, reviewReason?: string, extra: { theme?: string; viaQr?: boolean } = {}) {
  const settings = await getSettings(city);
  const path = `${crypto.randomUUID()}.png`;
  const up = await supabaseAdmin.storage.from(BUCKET).upload(path, png, { contentType: "image/png" });
  if (up.error) throw new Error(up.error.message);
  const approved = shouldAutoApprove(settings.approval_mode, outlineScore, !!reviewReason);
  const savedReason = reviewReason ?? (outlineNeedsReview(outlineScore) ? "outline-mismatch" : null);
  const { data: row, error } = await supabaseAdmin.from("scans").insert({
    city_id: city,
    character_id: characterId,
    first_name: firstName,
    image_path: path,
    screen_id: screenId,
    status: approved ? "approved" : "pending",
    approved_at: approved ? new Date().toISOString() : null,
    outline_score: outlineScore ?? null,
    review_reason: savedReason,
    world_theme: extra.theme ?? null,
  }).select("id").single();
  if (error) {
    await supabaseAdmin.storage.from(BUCKET).remove([path]);
    throw new Error(error.message);
  }
  const { date } = localParts(settings.timezone);
  const count = settings.scans_today_date === date ? settings.scans_today + 1 : 1;
  await supabaseAdmin.from("world_settings").update({ scans_today: count, scans_today_date: date }).eq("city_id", city);
  const held = holdKey(approved, savedReason);
  await bumpStats({ city, timezone: settings.timezone, characterId, screenId, theme: extra.theme }, {
    submitted: 1,
    ...(approved ? { auto_approved: 1 } : {}),
    ...(held ? { [held]: 1 } : {}),
    ...(firstName ? { named: 1 } : {}),
    ...(extra.viaQr ? { qr_launch: 1 } : {}),
    ...(outlineScore !== undefined ? { score_sum: outlineScore, score_count: 1 } : {}),
  });
  return { approved, id: row.id };
}

export async function listScreens(city = MAIN_CITY, includeArchived = false) {
  let q = supabaseAdmin.from("screens").select("id,label,theme,show_samples,archived").eq("active", true).eq("city_id", city).order("created_at", { ascending: true });
  if (!includeArchived) q = q.eq("archived", false);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.id, label: r.label, theme: r.theme, showSamples: r.show_samples, archived: r.archived }));
}

/** Missing IDs mean main; explicit unavailable IDs never route to a different library. */
export async function getScreen(id: string | undefined) {
  const { data: row, error } = await supabaseAdmin.from("screens")
    .select("id,label,theme,show_samples,city_id").eq("id", id || "main")
    .eq("active", true).eq("archived", false).maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new Error("This screen is unavailable. Please ask library staff for an active screen.");
  return { id: row.id, label: row.label, theme: row.theme, showSamples: row.show_samples, cityId: row.city_id };
}

/** minutes 0 = no time limit. */
export function lifetimeCutoff(minutes: number, now = Date.now()) {
  if (minutes <= 0) return "1970-01-01T00:00:00.000Z";
  return new Date(now - minutes * 60_000).toISOString();
}

/** Deletes scans and their pictures, only within one city. */
export async function deleteScans(ids: string[] | "all", city: string) {
  let removed = 0;
  const batches = ids === "all" ? ["all" as const] : Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, i * 100 + 100));
  for (const batch of batches) {
    for (;;) {
      let q = supabaseAdmin.from("scans").select("id,image_path").eq("city_id", city).order("id").limit(100);
      if (batch !== "all") q = q.in("id", batch);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      if (data.length === 0) break;
      const storage = await supabaseAdmin.storage.from(BUCKET).remove(data.map((r) => r.image_path));
      if (storage.error) throw new Error(storage.error.message);
      const deletion = await supabaseAdmin.from("scans").delete().eq("city_id", city).in("id", data.map((r) => r.id));
      if (deletion.error) throw new Error(deletion.error.message);
      removed += data.length;
    }
  }
  return removed;
}

/** Nightly privacy cleanup for every city at its own closing time; safe to call often. */
export async function runCleanupIfDue() {
  const { data, error } = await supabaseAdmin.from("world_settings").select("city_id,timezone,cleanup_time,last_cleanup_date");
  if (error) throw new Error(error.message);
  const results: { city: string; removed: number }[] = [];
  for (const s of data) {
    const { date, hm } = localParts(s.timezone);
    if (!cleanupDue(hm, date, s.cleanup_time, s.last_cleanup_date)) continue;
    const removed = await deleteScans("all", s.city_id);
    const completion = await supabaseAdmin.from("world_settings").update({ last_cleanup_date: date }).eq("city_id", s.city_id);
    if (completion.error) throw new Error(completion.error.message);
    results.push({ city: s.city_id, removed });
  }
  return { ran: results.length > 0, results };
}

export async function listCustomCharacters(city = MAIN_CITY) {
  const { data, error } = await supabaseAdmin.from("custom_characters")
    .select("id,label,zone,motion,size,art_data").eq("active", true).eq("city_id", city).order("created_at", { ascending: true }).limit(60);
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.id, label: r.label, zone: r.zone, motion: r.motion, size: r.size, artData: r.art_data }));
}

export async function customCharacterExists(id: string, city = MAIN_CITY) {
  const { data, error } = await supabaseAdmin.from("custom_characters").select("id").eq("id", id).eq("city_id", city).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data !== null;
}

export async function listCustomWorlds(city = MAIN_CITY) {
  const { data, error } = await supabaseAdmin.from("custom_worlds")
    .select("id,label,base_theme,areas").eq("active", true).eq("city_id", city).order("created_at", { ascending: true }).limit(40);
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.id, label: r.label, baseTheme: r.base_theme, areas: parseWorldAreas(r.areas) }));
}

/** An uploaded world's picture; pass a city to require that it belongs there. */
export async function getCustomWorldImage(id: string, city?: string) {
  let q = supabaseAdmin.from("custom_worlds").select("image_data").eq("id", id).eq("active", true);
  if (city) q = q.eq("city_id", city);
  const { data, error } = await q.maybeSingle();
  if (error) throw new Error(error.message);
  return data?.image_data ?? null;
}

/** Take-home keepsake: the cutout for one scan, while it still exists (deleted at nightly cleanup). */
export async function getKeepsakeScan(id: string) {
  const { data, error } = await supabaseAdmin.from("scans").select("character_id,first_name,image_path,city_id,screen_id,world_theme,created_at").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const tz = await supabaseAdmin.from("world_settings").select("timezone").eq("city_id", data.city_id).maybeSingle();
  if (tz.data) await bumpStats({ city: data.city_id, timezone: tz.data.timezone, at: new Date(data.created_at), characterId: data.character_id, screenId: data.screen_id, theme: data.world_theme }, { keepsake_opens: 1 });
  const urls = await signUrls([data.image_path]);
  return { characterId: data.character_id, name: data.first_name, url: urls[data.image_path] ?? "" };
}

export async function getCityName(id: string) {
  const { data } = await supabaseAdmin.from("cities").select("name").eq("id", id).eq("active", true).maybeSingle();
  return data?.name ?? null;
}

/** New city: its own PIN, settings row and first TV screen ("<id>-main"). */
export async function createCity(id: string, name: string, pin: string, timezone: string) {
  const salt = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("cities").insert({ id, name, pin_salt: salt, pin_hash: await hashPin(pin, salt) });
  if (error) throw new Error(error.code === "23505" ? "That web name is already taken" : error.message);
  const s = await supabaseAdmin.from("world_settings").insert({ city_id: id, timezone });
  const sc = s.error ? s : await supabaseAdmin.from("screens").insert({ id: `${id}-main`, label: "Main screen", city_id: id });
  if (sc.error) {
    await supabaseAdmin.from("world_settings").delete().eq("city_id", id);
    await supabaseAdmin.from("cities").delete().eq("id", id);
    throw new Error(sc.error.message);
  }
}

/** One self-service city per visitor address per hour; addresses are stored only as salted hashes. */
export async function checkSignupAllowed(ip: string, now = Date.now()) {
  const ipHash = await hashPin(ip, "city-signup");
  const since = new Date(now - 60 * 60_000).toISOString();
  const { count, error } = await supabaseAdmin.from("city_signups").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since);
  if (error) throw new Error(error.message);
  return (count ?? 0) === 0;
}

export async function recordSignup(ip: string, cityId: string) {
  const ipHash = await hashPin(ip, "city-signup");
  await supabaseAdmin.from("city_signups").insert({ ip_hash: ipHash, city_id: cityId });
}

/** Counts a staff decision in the anonymous tallies, filed under the hour the drawing was sent. */
export async function recordStaffOutcome(city: string, id: string, action: "approve" | "reject" | "remove", run: () => Promise<number>) {
  const { data: scan } = await supabaseAdmin.from("scans").select("character_id,screen_id,world_theme,created_at,status").eq("id", id).eq("city_id", city).maybeSingle();
  const count = await run();
  if (!scan || count === 0) return count;
  const created = new Date(scan.created_at);
  const delta = action === "approve"
    ? (scan.status === "pending" ? { staff_approved: 1, wait_seconds: Math.max(0, Math.round((Date.now() - created.getTime()) / 1000)), wait_count: 1 } : null)
    : scan.status === "pending" ? { rejected: 1 } : { removed: 1 };
  if (delta) {
    const settings = await getSettings(city);
    await bumpStats({ city, timezone: settings.timezone, at: created, characterId: scan.character_id, screenId: scan.screen_id, theme: scan.world_theme }, delta);
  }
  return count;
}
