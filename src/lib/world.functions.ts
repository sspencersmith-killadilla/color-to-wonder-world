import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CHARACTER_IDS } from "./characters/registry";
import { checkName } from "./name-filter";
import {
  deleteScans, getSettings, insertScan, requireStaff, signUrls, verifyPin,
} from "./world.server";
const admin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

const MAX_PNG_BYTES = 3 * 1024 * 1024;

// Patrons: submit a finished transparent cutout (never the camera photo).
export const submitScan = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      characterId: z.string().refine((v) => CHARACTER_IDS.includes(v)),
      firstName: z.string().max(16),
      pngBase64: z.string().min(100).max(Math.ceil((MAX_PNG_BYTES * 4) / 3) + 8),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const nameCheck = checkName(data.firstName);
    if (!nameCheck.ok) throw new Error(nameCheck.reason);
    const bytes = Uint8Array.from(atob(data.pngBase64), (c) => c.charCodeAt(0));
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (bytes.length > MAX_PNG_BYTES || !sig.every((b, i) => bytes[i] === b)) throw new Error("Invalid image");
    return insertScan(data.characterId, nameCheck.name, bytes);
  });

// The TV: approved characters + display settings. Only public-safe fields.
export const getWorld = createServerFn({ method: "GET" }).handler(async () => {
  const settings = await getSettings();
  const { data, error } = await (await admin())
    .from("scans").select("id,character_id,first_name,name_hidden,image_path,approved_at")
    .eq("status", "approved").order("approved_at", { ascending: false }).limit(35);
  if (error) throw new Error(error.message);
  const urls = await signUrls(data.map((r) => r.image_path));
  return {
    soundOn: settings.sound_on,
    reloadTime: settings.reload_time,
    characters: data.reverse().map((r) => ({
      id: r.id,
      characterId: r.character_id,
      name: r.name_hidden ? null : r.first_name,
      url: urls[r.image_path] ?? "",
      approvedAt: r.approved_at,
    })),
  };
});

const pinSchema = z.object({ pin: z.string().min(1).max(32) });

export const staffLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.parse(d))
  .handler(async ({ data }) => ({ ok: await verifyPin(data.pin) }));

export const getStaffData = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.parse(d))
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    const settings = await getSettings();
    const { data: rows, error } = await (await admin())
      .from("scans").select("id,character_id,first_name,name_hidden,image_path,status,created_at")
      .in("status", ["pending", "approved"]).order("created_at", { ascending: true }).limit(200);
    if (error) throw new Error(error.message);
    const urls = await signUrls(rows.map((r) => r.image_path));
    const { localParts } = await import("./local-time");
    const today = localParts(settings.timezone).date;
    return {
      settings: {
        approvalMode: settings.approval_mode, soundOn: settings.sound_on, reloadTime: settings.reload_time,
        cleanupTime: settings.cleanup_time, timezone: settings.timezone,
      },
      scansToday: settings.scans_today_date === today ? settings.scans_today : 0,
      scans: rows.map((r) => ({
        id: r.id, characterId: r.character_id, firstName: r.first_name, nameHidden: r.name_hidden,
        status: r.status, createdAt: r.created_at, url: urls[r.image_path] ?? "",
      })),
    };
  });

export const staffAction = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      action: z.enum(["approve", "reject", "remove", "hideName", "showName", "clearWorld"]),
      id: z.string().uuid().optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    if (data.action === "clearWorld") return { count: await deleteScans("all") };
    if (!data.id) throw new Error("Missing id");
    if (data.action === "reject" || data.action === "remove") return { count: await deleteScans([data.id]) };
    const patch =
      data.action === "approve" ? { status: "approved", approved_at: new Date().toISOString() }
      : { name_hidden: data.action === "hideName" };
    const { error } = await (await admin()).from("scans").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { count: 1 };
  });

const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const updateSettings = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      approvalMode: z.boolean().optional(),
      soundOn: z.boolean().optional(),
      reloadTime: hm.optional(),
      cleanupTime: hm.optional(),
      timezone: z.string().min(1).max(64).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    const patch: { approval_mode?: boolean; sound_on?: boolean; reload_time?: string; cleanup_time?: string; timezone?: string } = {};
    if (data.approvalMode !== undefined) patch.approval_mode = data.approvalMode;
    if (data.soundOn !== undefined) patch.sound_on = data.soundOn;
    if (data.reloadTime) patch.reload_time = data.reloadTime;
    if (data.cleanupTime) patch.cleanup_time = data.cleanupTime;
    if (data.timezone) patch.timezone = data.timezone;
    const { error } = await (await admin()).from("world_settings").update(patch).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
