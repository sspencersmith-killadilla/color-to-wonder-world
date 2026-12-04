import { z } from "zod";
import type { CharacterDef, ZoneId } from "./characters/registry";

const bandSchema = z.object({ top: z.number().min(0).max(1), bottom: z.number().min(0).max(1) })
  .refine((b) => b.bottom - b.top >= 0.1 - 1e-9, "An area needs at least 10% of the screen.");
export const worldAreasSchema = z.object({
  space: bandSchema.nullable(), sky: bandSchema.nullable(), kingdom: bandSchema.nullable(), ocean: bandSchema.nullable(),
  groundLine: z.number().min(0).max(1),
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
/** Flying motions share the remaining flight area; walkers and swimmers never cross habitats. */
export function characterArea(def: Pick<CharacterDef, "motion" | "zone">, areas: WorldAreas | null): ZoneId | null {
  const zone = def.motion === "dragon" ? "sky" : def.zone;
  if (!areas || areas[zone]) return zone;
  if (zone === "space" && areas.sky) return "sky";
  if (zone === "sky" && areas.space) return "space";
  return null;
}
/** Clamp roaming centers and walking feet, including narrow bands and resized TVs. */
export function actorBounds(areas: WorldAreas, zone: ZoneId, height: number, actorHeight: number) {
  const band = areas[zone];
  if (!band) return { top: height / 2, bottom: height / 2 };
  if (zone === "kingdom") {
    const center = Math.max(actorHeight / 2, Math.min(height - actorHeight / 2, areas.groundLine * height - actorHeight / 2));
    return { top: center, bottom: center };
  }
  const margin = Math.min(actorHeight / 2 + height * 0.02, (band.bottom - band.top) * height / 2);
  return { top: band.top * height + margin, bottom: band.bottom * height - margin };
}