import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/characters/registry";
import { actorBounds, AREA_PRESETS, characterArea, CLASSIC_AREAS, parseWorldAreas, PATH_SAMPLES, pathY, samplePath, worldAreasSchema } from "@/lib/world-areas";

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
    expect(characterArea({ zone: "sky", motion: "dragon" }, preset("space"))).toBe("space");
  });
  it("land and sky exclude sea and place walkers' feet on the marked line", () => {
    expect(offered("land-sky")).not.toContain("fish");
    const b = actorBounds(preset("land-sky"), "kingdom", 1000, 100);
    expect(b.top + 50).toBe(850);
    expect(b.bottom).toBe(b.top);
  });
  it("never turns an assigned ground character into a sky character because of its motion", () => {
    for (const motion of ["bird", "dragon", "rocket", "swim"] as const) {
      expect(characterArea({ zone: "kingdom", motion }, null)).toBe("kingdom");
      expect(characterArea({ zone: "kingdom", motion }, preset("land"))).toBe("kingdom");
      expect(characterArea({ zone: "kingdom", motion }, preset("sky"))).toBeNull();
    }
  });
  it("keeps a freehand flying path inside its assigned band even at the band edge", () => {
    const a = { ...CLASSIC_AREAS, paths: { sky: Array(PATH_SAMPLES).fill(0.99) as number[] } };
    const bounds = actorBounds(a, "sky", 1000, 100, 0.5);
    expect(bounds.top).toBeGreaterThanOrEqual(300);
    expect(bounds.bottom).toBeLessThanOrEqual(550);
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
  it("walkers follow a freehand walking path instead of a rigid line", () => {
    const hill = Array.from({ length: PATH_SAMPLES }, (_, i) => (i < 16 ? 0.9 : 0.7));
    const a = worldAreasSchema.parse({ ...preset("land-sky"), paths: { kingdom: hill } });
    expect(actorBounds(a, "kingdom", 1000, 100, 0).top + 50).toBe(900);
    expect(actorBounds(a, "kingdom", 1000, 100, 1).top + 50).toBe(700);
    expect(actorBounds(a, "kingdom", 1000, 100).top + 50).toBe(850);
  });
  it("flyers weave along a drawn flying path", () => {
    const wave = Array.from({ length: PATH_SAMPLES }, (_, i) => 0.2 + 0.3 * (i / (PATH_SAMPLES - 1)));
    const a = { ...preset("sky"), paths: { sky: wave } };
    const left = actorBounds(a, "sky", 1000, 100, 0), right = actorBounds(a, "sky", 1000, 100, 1);
    expect((left.top + left.bottom) / 2).toBe(200);
    expect((right.top + right.bottom) / 2).toBe(500);
  });
  it("turns a freehand stroke into an even path and ignores tiny scribbles", () => {
    const path = samplePath([{ x: 0.1, y: 0.5 }, { x: 0.5, y: 0.7 }, { x: 0.9, y: 0.6 }]);
    expect(path).toHaveLength(PATH_SAMPLES);
    expect(pathY({ ...CLASSIC_AREAS, paths: { kingdom: path ?? [] } }, "kingdom", 0.5)).toBeCloseTo(0.7, 2);
    expect(samplePath([{ x: 0.4, y: 0.5 }, { x: 0.5, y: 0.6 }])).toBeNull();
    expect(worldAreasSchema.safeParse({ ...CLASSIC_AREAS, paths: { sky: [0.5] } }).success).toBe(false);
  });
});
