import { characterSvg, renderArt } from "./art";

// World zones, top to bottom. A future world theme can relabel or restyle them.
export type ZoneId = "space" | "sky" | "kingdom" | "ocean";

// How a character moves. New characters can reuse an existing motion
// (a Dog could use "knight"-style walking) or add a new one in the engine.
export type MotionId = "swim" | "rocket" | "planet" | "bird" | "knight" | "princess" | "dragon";

export interface CharacterDef {
  id: string;
  label: string;
  /** Short name for nameplates: "Leo's Fish". */
  short: string;
  zone: ZoneId;
  motion: MotionId;
  artKey: string;
  /** Staff-uploaded line art as a base64 data URL (custom characters only). */
  artUrl?: string;
  /** True for characters staff added from the dashboard. */
  custom?: boolean;
  /** Size on the TV as a fraction of screen height. */
  size: number;
  emoji: string;
  /** Bright fills for demo sheets and sample characters, one palette per variant. */
  palettes: string[][];
}

export const CHARACTERS: CharacterDef[] = [
  { id: "fish", short: "Fish", label: "Tropical Fish", zone: "ocean", motion: "swim", artKey: "fish", size: 0.11, emoji: "🐠",
    palettes: [["#ff8a3d", "#2bb3c0", "#ffd23f"], ["#ff5d8f", "#7b61ff", "#ffe066"]] },
  { id: "rocket", short: "Rocket", label: "Rocket Ship", zone: "space", motion: "rocket", artKey: "rocket", size: 0.11, emoji: "🚀",
    palettes: [["#e8edf5", "#ff4d4d", "#4dd2ff", "#8a8f98"], ["#ffd23f", "#2f6bff", "#9cf6ff", "#555"]] },
  { id: "planet", short: "Planet", label: "Ringed Planet", zone: "space", motion: "planet", artKey: "planet", size: 0.13, emoji: "🪐",
    palettes: [["#ffb347", "#b48cff", "#ff7a59"], ["#5fd3a8", "#ffd23f", "#2f9e8f"]] },
  { id: "bird", short: "Songbird", label: "Songbird", zone: "sky", motion: "bird", artKey: "bird", size: 0.09, emoji: "🐦",
    palettes: [["#4da3ff", "#1f5fbf", "#ffe7a3", "#ff9f1c"], ["#ff6b6b", "#c92a2a", "#ffe3e3", "#ffb703"]] },
  { id: "knight", short: "Knight", label: "Brave Knight", zone: "kingdom", motion: "knight", artKey: "knight", size: 0.13, emoji: "🛡️",
    palettes: [["#c9d1dc", "#2f6bff", "#ff4d4d", "#ffcc33", "#eef2f7"], ["#b8c0cc", "#2e9e5b", "#ffcc33", "#8a5a2b", "#f5f7fa"]] },
  { id: "princess", short: "Princess", label: "Royal Princess", zone: "kingdom", motion: "princess", artKey: "princess", size: 0.13, emoji: "👑",
    palettes: [["#ff7eb6", "#ff4f9a", "#ffd23f", "#7a4b2a", "#ffd9b8"], ["#9b7bff", "#6f4bff", "#ffd23f", "#f2c14e", "#f1c7a1"]] },
  { id: "dragon", short: "Dragon", label: "Friendly Dragon", zone: "kingdom", motion: "dragon", artKey: "dragon", size: 0.15, emoji: "🐉",
    palettes: [["#4cc66b", "#ff9f40", "#fff0a8", "#ffcc33"], ["#8e6bff", "#ff6fa8", "#ffe1f0", "#ffd23f"]] },
];

export const CHARACTER_IDS = CHARACTERS.map((c) => c.id);

export function getCharacter(id: string): CharacterDef | undefined {
  return CHARACTERS.find((c) => c.id === id);
}

export const ZONE_IDS: ZoneId[] = ["space", "sky", "kingdom", "ocean"];
export const MOTION_IDS: MotionId[] = ["swim", "rocket", "planet", "bird", "knight", "princess", "dragon"];

/** Plain-language motion names for the staff dashboard. */
export const MOTION_LABELS: Record<MotionId, string> = {
  swim: "Swims", rocket: "Zooms", planet: "Floats slowly", bird: "Flies & glides",
  knight: "Marches", princess: "Twirls & walks", dragon: "Soars & swoops",
};
export const ZONE_LABELS: Record<ZoneId, string> = { space: "Space", sky: "Sky", kingdom: "Grounds", ocean: "Ocean" };

/** Only base64 PNG/JPEG/SVG data URLs: safe to place inside an SVG <image href>. */
export const ART_DATA_URL = /^data:image\/(png|jpeg|svg\+xml);base64,[A-Za-z0-9+/]+=*$/;

export interface CustomCharacterRow { id: string; label: string; zone: string; motion: string; size: number; artData: string }

export function customToDef(r: CustomCharacterRow): CharacterDef | null {
  const zone = ZONE_IDS.find((z) => z === r.zone);
  const motion = MOTION_IDS.find((m) => m === r.motion);
  if (!zone || !motion || !ART_DATA_URL.test(r.artData)) return null;
  return {
    id: r.id, label: r.label, short: r.label.split(" ").slice(-1)[0] ?? r.label, zone, motion, artKey: "",
    artUrl: r.artData, custom: true, size: Math.min(0.2, Math.max(0.06, r.size)), emoji: "✨", palettes: [],
  };
}

/** Built-ins plus active staff characters. */
export function mergeCatalog(custom: CustomCharacterRow[]): CharacterDef[] {
  return [...CHARACTERS, ...custom.map(customToDef).filter((d): d is CharacterDef => d !== null)];
}

/** Line art (uncolored) as SVG body in the 400x400 art box. */
export function artBody(def: CharacterDef, colors?: readonly string[]): string {
  if (def.artUrl) return `<image href="${def.artUrl}" x="0" y="0" width="400" height="400" preserveAspectRatio="xMidYMid meet"/>`;
  return renderArt(def.artKey, colors);
}

export function demoSvg(def: CharacterDef, variant = 0, size = 400): string {
  if (def.artUrl) return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 400 400">${artBody(def)}</svg>`;
  const palette = def.palettes[variant % def.palettes.length] ?? def.palettes[0];
  return characterSvg(def.artKey, palette, size);
}

// Sample characters preloaded on the TV so it never looks empty.
export const SAMPLE_CAST: { characterId: string; variant: number; name: string }[] = [
  { characterId: "fish", variant: 0, name: "Bubbles" },
  { characterId: "rocket", variant: 0, name: "Zoom" },
  { characterId: "planet", variant: 0, name: "Saturnina" },
  { characterId: "bird", variant: 0, name: "Tweety" },
  { characterId: "knight", variant: 0, name: "Sir Brave" },
  { characterId: "knight", variant: 1, name: "Sir Oak" },
  { characterId: "princess", variant: 0, name: "Rosa" },
  { characterId: "princess", variant: 1, name: "Violet" },
  { characterId: "dragon", variant: 0, name: "Sparky" },
];
