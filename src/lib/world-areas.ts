import { z } from "zod";
import type { CharacterDef, ZoneId } from "./characters/registry";

const bandSchema = z.object({ top: z.number().min(0).max(1), bottom: z.number().min(0).max(1) })
  .refine((b) => b.bottom - b.top >= 0.1 - 1e-9, "An area needs at least 10% of the screen.");
/** Freehand paths: evenly spaced heights (0–1) from the left edge to the right edge. */
export const PATH_SAMPLES = 33;
const pathSchema = z.array(z.number().min(0).max(1)).length(PATH_SAMPLES);
export const worldAreasSchema = z.object({
  space: bandSchema.nullable(), sky: bandSchema.nullable(), kingdom: bandSchema.nullable(), ocean: bandSchema.nullable(),
  groundLine: z.number().min(0).max(1),
  paths: z.object({ space: pathSchema.optional(), sky: pathSchema.optional(), kingdom: pathSchema.optional(), ocean: pathSchema.optional() }).optional(),
}).refine((a) => a.space || a.sky || a.kingdom || a.ocean, "Choose at least one area.")
  .refine((a) => !a.kingdom || (a.groundLine >= a.kingdom.top && a.groundLine <= a.kingdom.bottom), "Walking line must be on land.");
export type WorldAreas = z.infer<typeof worldAreasSchema>;
export const CLASSIC_AREAS: WorldAreas = {
  space: { top: 0, bottom: 0.25 }, sky: { top: 0.25, bottom: 0.6 },
  kingdom: { top: 0.6, bottom: 0.76 }, ocean: { top: 0.76, bottom: 1 }, groundLine: 0.72,
};
export const AREA_PRESETS: { id: string; label: string; areas: WorldAreas }[] = [
  { id: "classic", label: "Classic four areas", areas: CLASSIC_AREAS },
  { id: "sea", label: "All sea", areas: { space: null, sky: null, kingdom: null, ocean: { top: 0, bottom: 1 }, groundLine: 0.9 } },
  { id: "land", label: "All land", areas: { space: null, sky: null, kingdom: { top: 0, bottom: 1 }, ocean: null, groundLine: 0.85 } },
  { id: "sky", label: "All sky", areas: { space: null, sky: { top: 0, bottom: 1 }, kingdom: null, ocean: null, groundLine: 0.9 } },
  { id: "space", label: "All space", areas: { space: { top: 0, bottom: 1 }, sky: null, kingdom: null, ocean: null, groundLine: 0.9 } },
  { id: "land-sky", label: "Land & sky", areas: { space: null, sky: { top: 0, bottom: 0.6 }, kingdom: { top: 0.6, bottom: 1 }, ocean: null, groundLine: 0.85 } },
];
export function parseWorldAreas(value: unknown): WorldAreas | null {
  const result = worldAreasSchema.safeParse(value);
  return result.success ? result.data : null;
}
/** Habitat comes from the assigned zone, never the animation; sky and space can share a flight area. */
export function characterArea(def: Pick<CharacterDef, "motion" | "zone">, areas: WorldAreas | null): ZoneId | null {
  const zone = def.zone;
  if (!areas || areas[zone]) return zone;
  if (zone === "space" && areas.sky) return "sky";
  if (zone === "sky" && areas.space) return "space";
  return null;
}
/** Height of a zone's freehand path at horizontal position x (0–1), or null when none was drawn. */
export function pathY(areas: WorldAreas, zone: ZoneId, x: number): number | null {
  const path = areas.paths?.[zone];
  if (!path) return null;
  const f = Math.max(0, Math.min(1, x)) * (PATH_SAMPLES - 1);
  const i = Math.floor(f);
  const a = path[i] ?? 0.5, b = path[Math.min(PATH_SAMPLES - 1, i + 1)] ?? a;
  return a + (b - a) * (f - i);
}
/** Turn freehand pointer points (0–1 coords) into evenly spaced path samples; gaps are filled from neighbours. */
export function samplePath(points: { x: number; y: number }[]): number[] | null {
  if (points.length < 2) return null;
  const xs = points.map((p) => p.x);
  if (Math.max(...xs) - Math.min(...xs) < 0.3) return null;
  const sorted = [...points].sort((p, q) => p.x - q.x);
  return Array.from({ length: PATH_SAMPLES }, (_, i) => {
    const x = i / (PATH_SAMPLES - 1);
    const j = sorted.findIndex((p) => p.x >= x);
    const first = sorted[0], last = sorted[sorted.length - 1];
    let y: number;
    if (j <= 0) y = j === 0 && first ? first.y : last?.y ?? 0.5;
    else { const p = sorted[j - 1], q = sorted[j]; y = p && q ? (q.x === p.x ? q.y : p.y + (q.y - p.y) * ((x - p.x) / (q.x - p.x))) : 0.5; }
    return Math.round(Math.max(0, Math.min(1, y)) * 1000) / 1000;
  });
}
/** Clamp roaming centers and walking feet, including narrow bands and resized TVs. With x (0–1), follow a freehand path. */
export function actorBounds(areas: WorldAreas, zone: ZoneId, height: number, actorHeight: number, x?: number) {
  const band = areas[zone];
  if (!band) return { top: height / 2, bottom: height / 2 };
  const drawn = x === undefined ? null : pathY(areas, zone, x);
  if (zone === "kingdom") {
    const feet = drawn ?? areas.groundLine;
    const center = Math.max(actorHeight / 2, Math.min(height - actorHeight / 2, feet * height - actorHeight / 2));
    return { top: center, bottom: center };
  }
  if (drawn !== null) {
    // Flyers and swimmers weave along the drawn path, within a small lane around it.
    const lane = Math.min(actorHeight * 0.6, (band.bottom - band.top) * height / 4);
    const min = band.top * height + actorHeight / 2;
    const max = Math.max(min, band.bottom * height - actorHeight / 2);
    const c = Math.max(min, Math.min(max, drawn * height));
    return { top: Math.max(min, c - lane), bottom: Math.min(max, c + lane) };
  }
  const margin = Math.min(actorHeight / 2 + height * 0.02, (band.bottom - band.top) * height / 2);
  return { top: band.top * height + margin, bottom: band.bottom * height - margin };
}