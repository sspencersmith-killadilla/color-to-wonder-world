import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/characters/registry";
import { actorBounds, AREA_PRESETS, characterArea, CLASSIC_AREAS, parseWorldAreas, worldAreasSchema } from "@/lib/world-areas";

const preset = (id: string) => {
  const p = AREA_PRESETS.find((p) => p.id === id);
  if (!p) throw new Error("Missing preset");
  return p.areas;
};
const offered = (id: string) => CHARACTERS.filter((c) => characterArea(c, preset(id)) !== null).map((c) => c.id);
describe("uploaded world areas", () => {
  it("all sea offers only swimming characters across the full screen", () => {
    expect(offered("sea")).toEqual(["fish"]);
    expect(preset("sea").ocean).toEqual({ top: 0, bottom: 1 });
    expect(actorBounds(preset("sea"), "ocean", 1000, 100)).toEqual({ top: 70, bottom: 930 });
  });
  it("all land offers walkers, not fish or flying dragons", () => {
    expect(offered("land")).toEqual(["knight", "princess"]);
  });
  it("all sky shares the flight area with rockets, planets and dragons", () => {
    expect(offered("sky")).toEqual(["rocket", "planet", "bird", "dragon"]);
    expect(characterArea({ zone: "space", motion: "rocket" }, preset("sky"))).toBe("sky");
  });
  it("all space also accommodates birds and dragons", () => {
    expect(offered("space")).toEqual(["rocket", "planet", "bird", "dragon"]);
    expect(characterArea({ zone: "kingdom", motion: "dragon" }, preset("space"))).toBe("space");
  });
  it("land and sky exclude sea and place walkers' feet on the marked line", () => {
    expect(offered("land-sky")).not.toContain("fish");
    const b = actorBounds(preset("land-sky"), "kingdom", 1000, 100);
    expect(b.top + 50).toBe(850);
    expect(b.bottom).toBe(b.top);
  });
  it("custom combinations preserve individually marked ranges", () => {
    const a = { ...preset("sea"), sky: { top: 0, bottom: 0.3 }, ocean: { top: 0.3, bottom: 1 } };
    expect(worldAreasSchema.parse(a).ocean).toEqual({ top: 0.3, bottom: 1 });
    expect(actorBounds(a, "sky", 1000, 100)).toEqual({ top: 70, bottom: 230 });
  });
  it("rejects empty areas, reversed or too-small bands and walking lines outside land", () => {
    expect(worldAreasSchema.safeParse({ ...preset("sea"), ocean: null }).success).toBe(false);
    expect(worldAreasSchema.safeParse({ ...preset("sea"), ocean: { top: 0.8, bottom: 0.2 } }).success).toBe(false);
    expect(worldAreasSchema.safeParse({ ...preset("sea"), ocean: { top: 0, bottom: 0.05 } }).success).toBe(false);
    expect(worldAreasSchema.safeParse({ ...CLASSIC_AREAS, groundLine: 0.2 }).success).toBe(false);
  });
  it("leaves old uploaded worlds on the original layout", () => {
    expect(parseWorldAreas(null)).toBeNull();
    expect(CHARACTERS.filter((c) => characterArea(c, null) !== null)).toHaveLength(7);
  });
});