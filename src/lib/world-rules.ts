// Which characters appear in which world. Missing entry = every world.
export type CharacterWorlds = Record<string, string[]>;

export function allowedInWorld(map: CharacterWorlds, characterId: string, worldId: string): boolean {
  const list = map[characterId];
  return !list || list.length === 0 || list.includes(worldId);
}

export function parseCharacterWorlds(v: unknown): CharacterWorlds {
  const out: CharacterWorlds = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [k, list] of Object.entries(v as Record<string, unknown>)) {
    if (Array.isArray(list)) out[k] = list.filter((x): x is string => typeof x === "string");
  }
  return out;
}

/** Uploaded world backdrops: base64 PNG/JPEG only. */
export const WORLD_IMAGE_DATA_URL = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/;
export const CUSTOM_WORLD_ID = /^w-[a-z0-9-]+$/;

/**
 * Which approved characters stay on the TV. minutes 0 = no time limit; zoneLimit 0 = no per-zone cap.
 * With a cap, the newest `zoneLimit` per zone stay (the next arrival bumps the oldest).
 */
export function charactersOnScreen<T extends { approvedAt: string | null }>(
  list: T[], opts: { minutes: number; zoneLimit: number; zoneOf: (c: T) => string | undefined; now?: number },
): T[] {
  const now = opts.now ?? Date.now();
  const t = (c: T) => (c.approvedAt ? new Date(c.approvedAt).getTime() : now);
  const timed = opts.minutes > 0 ? list.filter((c) => t(c) + opts.minutes * 60_000 > now) : list;
  if (opts.zoneLimit <= 0) return timed;
  const newestFirst = [...timed].sort((a, b) => t(b) - t(a));
  const per = new Map<string, number>();
  const keep = new Set<T>();
  for (const c of newestFirst) {
    const z = opts.zoneOf(c) ?? "?";
    const n = per.get(z) ?? 0;
    if (n < opts.zoneLimit) { keep.add(c); per.set(z, n + 1); }
  }
  return timed.filter((c) => keep.has(c));
}
