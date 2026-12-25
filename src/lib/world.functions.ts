import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ART_DATA_URL, CHARACTERS, CHARACTER_IDS, MOTION_IDS, ZONE_IDS } from "./characters/registry";
import { crossCharacterMismatch, notASheetReason, sheetDoubt } from "./outline-match";
import { THEME_IDS } from "./themes";
import { checkName } from "./name-filter";
import { worldAreasSchema } from "./world-areas";
import { CUSTOM_WORLD_ID, WORLD_IMAGE_DATA_URL, parseCharacterWorlds } from "./world-rules";
import {
  customCharacterExists, deleteScans, getScreen, lifetimeCutoff, listScreens, getCustomWorldImage, getKeepsakeScan, getSettings, listCustomWorlds, insertScan, listCustomCharacters, requireStaff, signUrls, verifyPin, createCity, getCityName, MAIN_CITY, recordStaffOutcome,
} from "./world.server";
import { CITY_ID } from "./cities";
import { ISO_DATE, REPORT_PRESETS, clampRange, presetRange, previousRange } from "./reports";
import { loadReport } from "./reports.server";
import { localParts } from "./local-time";
import { parseArchivedCharacters, updateArchivedCharacters } from "./sheet-archive";
const admin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

const MAX_PNG_BYTES = 3 * 1024 * 1024;
const screenIdSchema = z.string().regex(/^[a-z0-9-]{1,48}$/);

// Patrons: submit a finished transparent cutout (never the camera photo).
export const submitScan = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      characterId: z.string().min(1).max(64),
      firstName: z.string().max(16),
      screenId: screenIdSchema.optional(),
      pngBase64: z.string().min(100).max(Math.ceil((MAX_PNG_BYTES * 4) / 3) + 8),
      // Real camera scans include the on-device score; template demos omit it.
      outlineScore: z.number().min(0).max(1).optional(),
      bestCharacterId: z.string().min(1).max(64).optional(),
      bestOutlineScore: z.number().min(0).max(1).optional(),
      // On-device signs that the photo is the printed sheet rather than any other picture.
      sheetCheck: z.object({
        standout: z.number().min(-1).max(1).optional(),
        paper: z.number().min(0).max(1),
        corners: z.number().int().min(0).max(4),
      }).optional(),
      // True when the family started from the QR code printed on this sheet.
      viaQr: z.boolean().optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const screen = await getScreen(data.screenId);
    if (!CHARACTER_IDS.includes(data.characterId) && !(await customCharacterExists(data.characterId, screen.cityId))) throw new Error("Unknown character");
    const settings = await getSettings(screen.cityId);
    if (parseArchivedCharacters(settings.archived_characters).includes(data.characterId)) throw new Error("This coloring sheet is archived. Please choose another sheet.");
    const nameCheck = checkName(data.firstName);
    if (!nameCheck.ok) throw new Error(nameCheck.reason);
    const bytes = Uint8Array.from(atob(data.pngBase64), (c) => c.charCodeAt(0));
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (bytes.length > MAX_PNG_BYTES || !sig.every((b, i) => bytes[i] === b)) throw new Error("Invalid image");
    let reviewReason: string | undefined;
    if (data.outlineScore !== undefined && crossCharacterMismatch(data.characterId, data.outlineScore, data.bestCharacterId, data.bestOutlineScore)) {
      const catalog = [...CHARACTERS, ...await listCustomCharacters(screen.cityId)];
      const best = catalog.find((c) => c.id === data.bestCharacterId);
      if (best) {
        const selected = catalog.find((c) => c.id === data.characterId);
        reviewReason = `Looks like ${best.label}, but ${selected?.label ?? "another character"} was selected.`;
      } else {
        reviewReason = "Another character scored higher; check the selected sheet.";
      }
    }
    if (!reviewReason && data.outlineScore !== undefined && data.sheetCheck && sheetDoubt(data.sheetCheck, data.outlineScore)) reviewReason = notASheetReason(data.sheetCheck);
    return insertScan(screen.cityId, data.characterId, nameCheck.name, bytes, screen.id, data.outlineScore, reviewReason, { theme: screen.theme, ...(data.viaQr ? { viaQr: true } : {}) });
  });

// The TV: approved characters + display settings. Only public-safe fields.
// Each screen shows only scans sent to it, for `character_minutes` after approval.
export const getWorld = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ screen: screenIdSchema.optional() }).parse(d ?? {}))
  .handler(async ({ data: input }) => {
  const screen = await getScreen(input.screen);
  const settings = await getSettings(screen.cityId);
  const { data, error } = await (await admin())
    .from("scans").select("id,character_id,first_name,name_hidden,image_path,approved_at")
    .eq("status", "approved").eq("city_id", screen.cityId).eq("screen_id", screen.id).gte("approved_at", lifetimeCutoff(settings.character_minutes)).order("approved_at", { ascending: false }).limit(120);
  if (error) throw new Error(error.message);
  const urls = await signUrls(data.map((r) => r.image_path));
  return {
    soundOn: settings.sound_on,
    showSamples: screen.showSamples,
    theme: screen.theme,
    screenId: screen.id,
    characterMinutes: settings.character_minutes,
    zoneLimit: settings.zone_limit,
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

const pinSchema = z.object({ pin: z.string().min(1).max(64) });

export const staffLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.parse(d))
  .handler(async ({ data }) => ({ ok: (await verifyPin(data.pin)) !== null }));

export const getStaffData = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const [settings, screens, cityName] = await Promise.all([getSettings(city), listScreens(city, true), getCityName(city)]);
    const cutoff = lifetimeCutoff(settings.character_minutes);
    const { data: rows, error } = await (await admin())
      .from("scans").select("id,character_id,first_name,name_hidden,image_path,status,created_at,screen_id,outline_score,review_reason")
      .eq("city_id", city).or(`status.eq.pending,and(status.eq.approved,approved_at.gte.${cutoff})`).order("created_at", { ascending: true }).limit(200);
    if (error) throw new Error(error.message);
    const urls = await signUrls(rows.map((r) => r.image_path));
    const today = localParts(settings.timezone).date;
    return {
      settings: {
        approvalMode: settings.approval_mode, soundOn: settings.sound_on, reloadTime: settings.reload_time,
        cleanupTime: settings.cleanup_time, timezone: settings.timezone, characterMinutes: settings.character_minutes, zoneLimit: settings.zone_limit,
      },
      screens: screens.filter((s) => !s.archived),
      archivedScreens: screens.filter((s) => s.archived),
      city: { id: city, name: cityName ?? city, isMain: city === MAIN_CITY },
      scansToday: settings.scans_today_date === today ? settings.scans_today : 0,
      scans: rows.map((r) => ({
        id: r.id, characterId: r.character_id, firstName: r.first_name, nameHidden: r.name_hidden,
        status: r.status, createdAt: r.created_at, screenId: r.screen_id, url: urls[r.image_path] ?? "",
        outlineScore: r.outline_score, reviewReason: r.review_reason,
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
    const city = await requireStaff(data.pin);
    if (data.action === "clearWorld") {
      const count = await deleteScans("all", city);
      const { error } = await (await admin()).from("screens").update({ show_samples: false }).eq("active", true).eq("city_id", city);
      if (error) throw new Error(error.message);
      return { count };
    }
    if (!data.id) throw new Error("Missing id");
    const id = data.id;
    if (data.action === "reject" || data.action === "remove") return { count: await recordStaffOutcome(city, id, data.action, () => deleteScans([id], city)) };
    const patch =
      data.action === "approve" ? { status: "approved", approved_at: new Date().toISOString() }
      : { name_hidden: data.action === "hideName" };
    const update = async () => {
      const { error } = await (await admin()).from("scans").update(patch).eq("id", id).eq("city_id", city);
      if (error) throw new Error(error.message);
      return 1;
    };
    return { count: data.action === "approve" ? await recordStaffOutcome(city, id, "approve", update) : await update() };
  });

/** Staff: anonymous totals for this library only. Counts, never drawings or names. */
export const getReport = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      preset: z.enum(REPORT_PRESETS).optional(),
      from: z.string().regex(ISO_DATE).optional(),
      to: z.string().regex(ISO_DATE).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const settings = await getSettings(city);
    const today = localParts(settings.timezone).date;
    const range = data.from && data.to ? clampRange(data.from, data.to, today) : presetRange(data.preset ?? "30d", today);
    const before = previousRange(range.from, range.to);
    const [current, previous] = await Promise.all([loadReport(city, range.from, range.to), loadReport(city, before.from, before.to)]);
    return { ...range, today, report: current, previousTotals: previous.totals };
  });

const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const updateSettings = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      approvalMode: z.boolean().optional(),
      soundOn: z.boolean().optional(),
      characterMinutes: z.number().int().min(0).max(600).optional(),
      zoneLimit: z.number().int().min(0).max(30).optional(),
      reloadTime: hm.optional(),
      cleanupTime: hm.optional(),
      timezone: z.string().min(1).max(64).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const patch: { approval_mode?: boolean; sound_on?: boolean; character_minutes?: number; zone_limit?: number; reload_time?: string; cleanup_time?: string; timezone?: string } = {};
    if (data.approvalMode !== undefined) patch.approval_mode = data.approvalMode;
    if (data.soundOn !== undefined) patch.sound_on = data.soundOn;
    if (data.characterMinutes !== undefined) patch.character_minutes = data.characterMinutes;
    if (data.zoneLimit !== undefined) patch.zone_limit = data.zoneLimit;
    if (data.reloadTime) patch.reload_time = data.reloadTime;
    if (data.cleanupTime) patch.cleanup_time = data.cleanupTime;
    if (data.timezone) patch.timezone = data.timezone;
    const { error } = await (await admin()).from("world_settings").update(patch).eq("city_id", city);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Staff: screens (each TV has its own world, demo switch and submissions).
export const updateScreen = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    pinSchema.extend({
      id: screenIdSchema,
      label: z.string().trim().min(2).max(28).regex(/^[A-Za-z0-9][A-Za-z0-9 ']*$/).optional(),
      showSamples: z.boolean().optional(),
      theme: z.string().refine((v) => THEME_IDS.includes(v) || CUSTOM_WORLD_ID.test(v)).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    if (data.theme && parseArchivedCharacters((await getSettings(city)).archived_worlds).includes(data.theme)) throw new Error("Restore this world before selecting it");
    if (data.theme && !THEME_IDS.includes(data.theme) && !(await getCustomWorldImage(data.theme, city))) throw new Error("Unknown world");
    const patch: { label?: string; show_samples?: boolean; theme?: string } = {};
    if (data.label) patch.label = data.label;
    if (data.showSamples !== undefined) patch.show_samples = data.showSamples;
    if (data.theme) patch.theme = data.theme;
    const { error } = await (await admin()).from("screens").update(patch).eq("id", data.id).eq("city_id", city);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const addScreen = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ label: z.string().trim().min(2).max(28).regex(/^[A-Za-z0-9][A-Za-z0-9 ']*$/) }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const slug = data.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "screen";
    const id = `${slug}-${crypto.randomUUID().slice(0, 4)}`;
    const { error } = await (await admin()).from("screens").insert({ id, label: data.label, city_id: city });
    if (error) throw new Error(error.message);
    return { id };
  });

export const removeScreen = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: screenIdSchema }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    if (data.id === "main" || data.id === `${city}-main`) throw new Error("The main screen can't be removed");
    const { error } = await (await admin()).from("screens").update({ active: false }).eq("id", data.id).eq("city_id", city);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Public: the character catalog (built-ins live in code; staff-added ones come from here) + theme.
export const getCatalog = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ screen: screenIdSchema.optional() }).parse(d ?? {}))
  .handler(async ({ data }) => {
  const screen = await getScreen(data.screen);
  const [custom, worlds, settings] = await Promise.all([listCustomCharacters(screen.cityId), listCustomWorlds(screen.cityId), getSettings(screen.cityId)]);
  return { custom, worlds, theme: screen.theme, characterWorlds: parseCharacterWorlds(settings.character_worlds), archivedCharacters: parseArchivedCharacters(settings.archived_characters), archivedWorlds: parseArchivedCharacters(settings.archived_worlds) };
});

/** Staff catalogs never resolve through a public screen fallback or another library. */
export const getStaffCatalog = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ screen: screenIdSchema.optional() }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const screens = await listScreens(city);
    const screen = data.screen ? screens.find((s) => s.id === data.screen) : screens[0];
    if (!screen) throw new Error("Screen unavailable for this library");
    const [custom, worlds, settings] = await Promise.all([listCustomCharacters(city), listCustomWorlds(city), getSettings(city)]);
    return { custom, worlds, theme: screen.theme, characterWorlds: parseCharacterWorlds(settings.character_worlds), archivedCharacters: parseArchivedCharacters(settings.archived_characters), archivedWorlds: parseArchivedCharacters(settings.archived_worlds) };
  });

export const setSheetArchived = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ characterId: z.string().min(1).max(64), archived: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    if (!CHARACTER_IDS.includes(data.characterId) && !(await customCharacterExists(data.characterId, city))) throw new Error("Unknown character");
    const settings = await getSettings(city);
    const archived = updateArchivedCharacters(settings.archived_characters, data.characterId, data.archived);
    const { error } = await (await admin()).from("world_settings").update({ archived_characters: archived }).eq("city_id", city);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setWorldArchived = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: z.string().min(1).max(64), archived: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    if (!THEME_IDS.includes(data.id) && !(await getCustomWorldImage(data.id, city))) throw new Error("Unknown world");
    const settings = await getSettings(city);
    const archived = updateArchivedCharacters(settings.archived_worlds, data.id, data.archived);
    const { error } = await (await admin()).from("world_settings").update({ archived_worlds: archived }).eq("city_id", city);
    if (error) throw new Error(error.message);
    return { ok: true, archivedWorlds: archived };
  });

export const setScreenArchived = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: screenIdSchema, archived: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const screens = await listScreens(city, true);
    const screen = screens.find((s) => s.id === data.id);
    if (!screen) throw new Error("Unknown screen");
    if (data.archived && !screen.archived && screens.filter((s) => !s.archived).length <= 1) throw new Error("Keep at least one active screen");
    const { error } = await (await admin()).from("screens").update({ archived: data.archived }).eq("id", data.id).eq("city_id", city);
    if (error) throw new Error(error.message);
    return { ok: true };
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
      areas: worldAreasSchema.optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const slug = data.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "world";
    const id = `w-${slug}-${crypto.randomUUID().slice(0, 6)}`;
    const { error } = await (await admin()).from("custom_worlds").insert({ id, label: data.label, base_theme: data.baseTheme, image_data: data.imageData, areas: data.areas ?? null, city_id: city });
    if (error) throw new Error(error.message);
    return { id };
  });

export const updateWorldAreas = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: z.string().regex(CUSTOM_WORLD_ID), areas: worldAreasSchema }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const { data: row, error } = await (await admin()).from("custom_worlds")
      .update({ areas: data.areas }).eq("id", data.id).eq("city_id", city).eq("active", true).select("id").single();
    if (error || !row) throw new Error(error?.message ?? "Unknown world");
    // The existing screen doorbell makes TVs and scanners refetch their catalog immediately.
    const { error: notifyError } = await (await admin()).from("screens").update({ theme: data.id }).eq("theme", data.id).eq("city_id", city).eq("active", true);
    if (notifyError) throw new Error(notifyError.message);
    return { ok: true };
  });

export const removeCustomWorld = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: z.string().regex(CUSTOM_WORLD_ID) }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const db = await admin();
    await db.from("screens").update({ theme: "storybook" }).eq("theme", data.id).eq("city_id", city);
    const { error } = await db.from("custom_worlds").update({ active: false }).eq("id", data.id).eq("city_id", city);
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
    const city = await requireStaff(data.pin);
    const settings = await getSettings(city);
    const map = parseCharacterWorlds(settings.character_worlds);
    if (data.worlds.length === 0) delete map[data.characterId];
    else map[data.characterId] = [...new Set(data.worlds)];
    const { error } = await (await admin()).from("world_settings").update({ character_worlds: map }).eq("city_id", city);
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
      worlds: z.array(z.string().refine((v) => THEME_IDS.includes(v) || CUSTOM_WORLD_ID.test(v))).min(1).max(60),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const [settings, customWorlds] = await Promise.all([getSettings(city), listCustomWorlds(city)]);
    const archived = parseArchivedCharacters(settings.archived_worlds);
    const worlds = [...new Set(data.worlds)];
    if (worlds.some((id) => archived.includes(id) || (!THEME_IDS.includes(id) && !customWorlds.some((w) => w.id === id)))) throw new Error("Choose active worlds from your library");
    const slug = data.label.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "character";
    const id = `c-${slug}-${crypto.randomUUID().slice(0, 6)}`;
    const { error } = await (await admin()).from("custom_characters").insert({
      id, label: data.label, zone: data.zone, motion: data.motion, size: data.size, art_data: data.artData, city_id: city, active: false,
    });
    if (error) throw new Error(error.message);
    const map = parseCharacterWorlds(settings.character_worlds);
    map[id] = worlds;
    const saved = await (await admin()).from("world_settings").update({ character_worlds: map }).eq("city_id", city);
    if (saved.error) throw new Error(saved.error.message);
    const activated = await (await admin()).from("custom_characters").update({ active: true }).eq("id", id).eq("city_id", city);
    if (activated.error) throw new Error(activated.error.message);
    return { id };
  });

export const removeCustomCharacter = createServerFn({ method: "POST" })
  .inputValidator((d) => pinSchema.extend({ id: z.string().regex(/^c-[a-z0-9-]+$/) }).parse(d))
  .handler(async ({ data }) => {
    const city = await requireStaff(data.pin);
    const { error } = await (await admin()).from("custom_characters").update({ active: false }).eq("id", data.id).eq("city_id", city);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Public: a family's take-home keepsake. The unguessable scan id is the key; it stops working
// once the scan is deleted at the nightly cleanup (or rejected/removed by staff).
export const getKeepsake = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => ({ keepsake: await getKeepsakeScan(data.id) }));

const cityPin = z.string().regex(/^\d{4,12}$/);

/** Public: a city's display name for the staff sign-in screen. */
export const getCityLabel = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().regex(CITY_ID) }).parse(d))
  .handler(async ({ data }) => ({ name: await getCityName(data.id) }));

/** Public self-service: any library can create its own city. Limited to one per visitor address per hour. */
export const registerCity = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    id: z.string().regex(CITY_ID).refine((v) => v !== MAIN_CITY && !v.startsWith("main")),
    name: z.string().trim().min(2).max(48),
    cityPin,
    timezone: z.string().min(1).max(64),
  }).parse(d))
  .handler(async ({ data }) => {
    try { new Intl.DateTimeFormat("en-US", { timeZone: data.timezone }); } catch { throw new Error("Unknown time zone"); }
    const { getRequestIP } = await import("@tanstack/react-start/server");
    const { checkSignupAllowed, recordSignup } = await import("./world.server");
    const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    if (!(await checkSignupAllowed(ip))) throw new Error("RATE_LIMIT");
    await createCity(data.id, data.name, data.cityPin, data.timezone);
    await recordSignup(ip, data.id);
    return { id: data.id, screenId: `${data.id}-main` };
  });
