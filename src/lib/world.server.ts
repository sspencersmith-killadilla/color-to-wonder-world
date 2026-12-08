import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { cleanupDue, localParts } from "./local-time";
import { outlineNeedsReview, shouldAutoApprove } from "./outline-match";
import { parseWorldAreas } from "./world-areas";
import { splitCredential } from "./cities";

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

export async function insertScan(city: string, characterId: string, firstName: string | null, png: Uint8Array, screenId = "main", outlineScore?: number, reviewReason?: string) {
  const settings = await getSettings(city);
  const path = `${crypto.randomUUID()}.png`;
  const up = await supabaseAdmin.storage.from(BUCKET).upload(path, png, { contentType: "image/png" });
  if (up.error) throw new Error(up.error.message);
  const approved = shouldAutoApprove(settings.approval_mode, outlineScore, !!reviewReason);
  const { data: row, error } = await supabaseAdmin.from("scans").insert({
    city_id: city,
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
  await supabaseAdmin.from("world_settings").update({ scans_today: count, scans_today_date: date }).eq("city_id", city);
  return { approved, id: row.id };
}

export async function listScreens(city = MAIN_CITY) {
  const { data, error } = await supabaseAdmin.from("screens").select("id,label,theme,show_samples").eq("active", true).eq("city_id", city).order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.id, label: r.label, theme: r.theme, showSamples: r.show_samples }));
}

/** The requested screen (any city) with its city, falling back to the main screen when missing or removed. */
export async function getScreen(id: string | undefined) {
  const q = supabaseAdmin.from("screens").select("id,label,theme,show_samples,city_id").eq("active", true);
  const { data, error } = await q.in("id", id && id !== "main" ? [id, "main"] : ["main"]);
  if (error) throw new Error(error.message);
  const row = data.find((r) => r.id === id) ?? data.find((r) => r.id === "main");
  if (!row) return { id: "main", label: "Main screen", theme: "storybook", showSamples: true, cityId: MAIN_CITY };
  return { id: row.id, label: row.label, theme: row.theme, showSamples: row.show_samples, cityId: row.city_id };
}

/** minutes 0 = no time limit. */
export function lifetimeCutoff(minutes: number, now = Date.now()) {
  if (minutes <= 0) return "1970-01-01T00:00:00.000Z";
  return new Date(now - minutes * 60_000).toISOString();
}

/** Deletes scans and their pictures, only within one city. */
export async function deleteScans(ids: string[] | "all", city: string) {
  const q = supabaseAdmin.from("scans").select("id,image_path").eq("city_id", city);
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

/** Nightly privacy cleanup for every city at its own closing time; safe to call often. */
export async function runCleanupIfDue() {
  const { data, error } = await supabaseAdmin.from("world_settings").select("city_id,timezone,cleanup_time,last_cleanup_date");
  if (error) throw new Error(error.message);
  const results: { city: string; removed: number }[] = [];
  for (const s of data) {
    const { date, hm } = localParts(s.timezone);
    if (!cleanupDue(hm, date, s.cleanup_time, s.last_cleanup_date)) continue;
    const removed = await deleteScans("all", s.city_id);
    await supabaseAdmin.from("world_settings").update({ last_cleanup_date: date }).eq("city_id", s.city_id);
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
  const { data, error } = await supabaseAdmin.from("scans").select("character_id,first_name,image_path").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const urls = await signUrls([data.image_path]);
  return { characterId: data.character_id, name: data.first_name, url: urls[data.image_path] ?? "" };
}

export async function listCities() {
  const { data, error } = await supabaseAdmin.from("cities").select("id,name").eq("active", true).order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data;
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

export async function setCityPin(id: string, pin: string) {
  const salt = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("cities").update({ pin_salt: salt, pin_hash: await hashPin(pin, salt) }).eq("id", id).neq("id", MAIN_CITY);
  if (error) throw new Error(error.message);
}

export async function removeCity(id: string) {
  if (id === MAIN_CITY) throw new Error("The main city can't be removed");
  await deleteScans("all", id);
  await supabaseAdmin.from("screens").update({ active: false }).eq("city_id", id);
  const { error } = await supabaseAdmin.from("cities").update({ active: false }).eq("id", id);
  if (error) throw new Error(error.message);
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
