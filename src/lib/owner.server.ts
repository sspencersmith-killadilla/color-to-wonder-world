import { useSession, setResponseHeader } from "@tanstack/react-start/server";
import { cityTotals, deleteCityStats } from "./reports.server";
import { createHash, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { deleteScans, hashPin, MAIN_CITY } from "./world.server";

function config() {
  const secret = process.env["OWNER_SESSION_SECRET"];
  if (!secret || secret.length < 32) throw new Error("Owner access is not configured");
  return { password: secret, name: "storyworld-owner", maxAge: 60 * 60 * 8,
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" } };
}
function fingerprint(value: string) { return createHash("sha256").update(value).digest("hex"); }
export function ownerPasswordMatches(input: string, expected: string | undefined, staff: string | undefined): boolean {
  if (!expected || expected.length < 12 || expected === staff) return false;
  return timingSafeEqual(createHash("sha256").update(input).digest(), createHash("sha256").update(expected).digest());
}
export async function ownerSession() {
  setResponseHeader("Cache-Control", "no-store");
  return useSession<{ verified?: string }>(config());
}
export async function requireOwner() {
  const session = await ownerSession();
  const expected = process.env["OWNER_PASSWORD"];
  if (!expected || expected.length < 12 || expected === process.env["STAFF_PIN"] || session.data.verified !== fingerprint(expected)) throw new Error("Owner sign-in required");
  return session;
}
export async function unlockOwner(password: string) {
  const expected = process.env["OWNER_PASSWORD"];
  if (!ownerPasswordMatches(password, expected, process.env["STAFF_PIN"])) return { ok: false };
  const session = await ownerSession();
  await session.update({ verified: fingerprint(expected!) });
  return { ok: true };
}
export async function listOwnerLibraries(page: number) {
  await requireOwner();
  const { data, error, count } = await supabaseAdmin.from("cities").select("id,name,active,created_at", { count: "exact" }).neq("id", MAIN_CITY).order("created_at", { ascending: false }).order("id").range(page * 50, page * 50 + 49);
  if (error) throw new Error(error.message);
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  const drawings = await cityTotals(data.map((c) => c.id), since);
  return { libraries: data.map((c) => ({ id: c.id, name: c.name, active: c.active, createdAt: c.created_at, drawings30: drawings[c.id] ?? 0 })), total: count ?? 0 };
}
export async function resetLibraryPin(id: string, pin: string) {
  await requireOwner();
  if (id === MAIN_CITY) throw new Error("The founding library uses its own configured staff PIN");
  const salt = crypto.randomUUID();
  const { data, error } = await supabaseAdmin.from("cities").update({ pin_salt: salt, pin_hash: await hashPin(pin, salt) }).eq("id", id).eq("active", true).select("id").single();
  if (error || !data) throw new Error("Library unavailable");
}
export async function removeLibrary(id: string) {
  await requireOwner();
  if (id === MAIN_CITY) throw new Error("The founding library cannot be removed");
  const { data, error } = await supabaseAdmin.from("cities").select("id").eq("id", id).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Library unavailable");
  // Disable access before draining its drawings; a failed cleanup can be retried safely.
  const screens = await supabaseAdmin.from("screens").update({ active: false }).eq("city_id", id);
  if (screens.error) throw new Error(screens.error.message);
  await deleteScans("all", id);
  await deleteCityStats(id);
  const removed = await supabaseAdmin.from("cities").update({ active: false }).eq("id", id);
  if (removed.error) throw new Error(removed.error.message);
}
