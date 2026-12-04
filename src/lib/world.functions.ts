import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ART_DATA_URL, CHARACTER_IDS, MOTION_IDS, ZONE_IDS } from "./characters/registry";
import { THEME_IDS } from "./themes";
import { checkName } from "./name-filter";
import { CUSTOM_WORLD_ID, WORLD_IMAGE_DATA_URL, parseCharacterWorlds } from "./world-rules";
import {
  customCharacterExists, deleteScans, getCustomWorldImage, getKeepsakeScan, getSettings, listCustomWorlds, insertScan, listCustomCharacters, requireStaff, signUrls, verifyPin,
} from "./world.server";
const admin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

const MAX_PNG_BYTES = 3 * 1024 * 1024;

// Patrons: submit a finished transparent cutout (never the camera photo).
export const submitScan = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      characterId: z.string().min(1).max(64),
      firstName: z.string().max(16),
      pngBase64: z.string().min(100).max(Math.ceil((MAX_PNG_BYTES * 4) / 3) + 8),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    if (!CHARACTER_IDS.includes(data.characterId) && !(await customCharacterExists(data.characterId))) throw new Error("Unknown character");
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
    showSamples: settings.show_samples,
    theme: settings.theme,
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
        approvalMode: settings.approval_mode, soundOn: settings.sound_on, showSamples: settings.show_samples, reloadTime: settings.reload_time,
        cleanupTime: settings.cleanup_time, timezone: settings.timezone, theme: settings.theme,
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
    if (data.action === "clearWorld") {
      const count = await deleteScans("all");
      const { error } = await (await admin()).from("world_settings").update({ show_samples: false }).eq("id", 1);
      if (error) throw new Error(error.message);
      return { count };
    }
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
      showSamples: z.boolean().optional(),
      reloadTime: hm.optional(),
      cleanupTime: hm.optional(),
      timezone: z.string().min(1).max(64).optional(),
      theme: z.string().refine((v) => THEME_IDS.includes(v) || CUSTOM_WORLD_ID.test(v)).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    if (data.theme && !THEME_IDS.includes(data.theme) && !(await getCustomWorldImage(data.theme))) throw new Error("Unknown world");
    const patch: { approval_mode?: boolean; sound_on?: boolean; show_samples?: boolean; reload_time?: string; cleanup_time?: string; timezone?: string; theme?: string } = {};
    if (data.approvalMode !== undefined) patch.approval_mode = data.approvalMode;
    if (data.soundOn !== undefined) patch.sound_on = data.soundOn;
    if (data.showSamples !== undefined) patch.show_samples = data.showSamples;
    if (data.reloadTime) patch.reload_time = data.reloadTime;
    if (data.cleanupTime) patch.cleanup_time = data.cleanupTime;
    if (data.timezone) patch.timezone = data.timezone;
    if (data.theme) patch.theme = data.theme;
    const { error } = await (await admin()).from("world_settings").update(patch).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Public: the character catalog (built-ins live in code; staff-added ones come from here) + theme.
export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const [custom, worlds, settings] = await Promise.all([listCustomCharacters(), listCustomWorlds(), getSettings()]);
  return { custom, worlds, theme: settings.theme, characterWorlds: parseCharacterWorlds(settings.character_worlds) };
});

// Public: an uploaded world's background picture (fetched separately so the catalog stays small).
export const getWorldImage = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().regex(CUSTOM_WORLD_ID) }).parse(d))
  .handler(async ({ data }) => ({ image: await getCustomWorldImage(data.id) }));

const MAX_WORLD_CHARS = 2_000_000;
export const addCustomWorld = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      label: z.string().trim().min(2).max(28).regex(/^[A-Za-z0-9][A-Za-z0-9 ']*$/),
      baseTheme: z.string().refine((v) => THEME_IDS.includes(v)),
      imageData: z.string().max(MAX_WORLD_CHARS).regex(WORLD_IMAGE_DATA_URL),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    const slug = data.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "world";
    const id = `w-${slug}-${crypto.randomUUID().slice(0, 6)}`;
    const { error } = await (await admin()).from("custom_worlds").insert({ id, label: data.label, base_theme: data.baseTheme, image_data: data.imageData });
    if (error) throw new Error(error.message);
    return { id };
  });

export const removeCustomWorld = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: z.string().regex(CUSTOM_WORLD_ID) }).parse(d))
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    const db = await admin();
    const settings = await getSettings();
    if (settings.theme === data.id) await db.from("world_settings").update({ theme: "storybook" }).eq("id", 1);
    const { error } = await db.from("custom_worlds").update({ active: false }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Staff: limit a character to some worlds; an empty list means every world. */
export const setCharacterWorlds = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      characterId: z.string().min(1).max(64),
      worlds: z.array(z.string().refine((v) => THEME_IDS.includes(v) || CUSTOM_WORLD_ID.test(v))).max(60),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    const settings = await getSettings();
    const map = parseCharacterWorlds(settings.character_worlds);
    if (data.worlds.length === 0) delete map[data.characterId];
    else map[data.characterId] = [...new Set(data.worlds)];
    const { error } = await (await admin()).from("world_settings").update({ character_worlds: map }).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const MAX_ART_CHARS = 700_000;
export const addCustomCharacter = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      label: z.string().trim().min(2).max(28).regex(/^[A-Za-z][A-Za-z ']*$/),
      zone: z.enum(ZONE_IDS as [string, ...string[]]),
      motion: z.enum(MOTION_IDS as [string, ...string[]]),
      size: z.number().min(0.06).max(0.2),
      artData: z.string().max(MAX_ART_CHARS).regex(ART_DATA_URL),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    const slug = data.label.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "character";
    const id = `c-${slug}-${crypto.randomUUID().slice(0, 6)}`;
    const { error } = await (await admin()).from("custom_characters").insert({
      id, label: data.label, zone: data.zone, motion: data.motion, size: data.size, art_data: data.artData,
    });
    if (error) throw new Error(error.message);
    return { id };
  });

export const removeCustomCharacter = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: z.string().regex(/^c-[a-z0-9-]+$/) }).parse(d))
  .handler(async ({ data }) => {
    await requireStaff(data.pin);
    const { error } = await (await admin()).from("custom_characters").update({ active: false }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Public: a family's take-home keepsake. The unguessable scan id is the key; it stops working
// once the scan is deleted at the nightly cleanup (or rejected/removed by staff).
export const getKeepsake = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => ({ keepsake: await getKeepsakeScan(data.id) }));
