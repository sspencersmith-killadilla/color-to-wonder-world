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
