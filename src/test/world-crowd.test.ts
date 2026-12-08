import { describe, expect, it, vi } from "vitest";
import { WorldEngine } from "@/components/world/engine";
import { CHARACTERS, MOTION_IDS, ZONE_IDS } from "@/lib/characters/registry";
import { CLASSIC_AREAS, PATH_SAMPLES, pathY, type WorldAreas } from "@/lib/world-areas";

interface TestActor { id: string; x: number; y: number; baseY: number; w: number; h: number; vx: number; lane: number; def: { motion: string }; }
interface EngineProbe { actors: TestActor[]; t: number; update(dt: number): void; }
function setup(width = 1280, height = 900) {
  const gradient = { addColorStop: () => {} };
  const ctx = new Proxy({}, { get: (_, key) => key === "createLinearGradient" || key === "createRadialGradient"
    ? () => gradient : key === "measureText" ? () => ({ width: 40 }) : () => {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as CanvasRenderingContext2D);
  const canvas = document.createElement("canvas");
  canvas.getBoundingClientRect = () => ({ width, height, x: 0, y: 0, top: 0, left: 0, right: width, bottom: height, toJSON: () => ({}) });
  const engine = new WorldEngine(canvas);
  const img = document.createElement("canvas"); img.width = img.height = 360;
  return { engine, img, probe: engine as unknown as EngineProbe };
}
function advance(probe: EngineProbe, frames: number) {
  for (let i = 0; i < frames; i++) { probe.t += 1 / 60; probe.update(1 / 60); }
}
describe("world crowd integration", () => {
  it.each(ZONE_IDS)("keeps every motion inside the assigned %s habitat on built-in worlds", (zone) => {
    const { engine, img, probe } = setup();
    const base = CHARACTERS[0];
    if (!base) throw new Error("Character missing");
    for (const motion of MOTION_IDS) engine.add({ id: motion, def: { ...base, zone, motion, size: 0.09 }, img, name: null, isSample: false, arrive: true });
    const band = CLASSIC_AREAS[zone];
    if (!band) throw new Error("Habitat missing");
    for (let frame = 0; frame < 1800; frame++) {
      advance(probe, 1);
      for (const a of probe.actors) {
        expect(a.y - a.h / 2).toBeGreaterThanOrEqual(band.top * 900 - 0.001);
        expect(a.y + a.h / 2).toBeLessThanOrEqual(band.bottom * 900 + 0.001);
      }
    }
    expect(probe.actors).toHaveLength(7);
    engine.stop(); vi.restoreAllMocks();
  });
  it.each(["bird", "dragon", "rocket"] as const)("keeps ground-assigned %s motion hovering near a freehand ground path", (motion) => {
    const { engine, img, probe } = setup(390, 844);
    const areas: WorldAreas = { ...CLASSIC_AREAS, kingdom: { top: 0.5, bottom: 0.95 }, groundLine: 0.8,
      paths: { kingdom: Array.from({ length: PATH_SAMPLES }, (_, i) => 0.8 + 0.04 * Math.sin(i / 32 * Math.PI * 2)) } };
    engine.setAreas(areas);
    const base = CHARACTERS[0];
    if (!base) throw new Error("Character missing");
    engine.add({ id: "ground-flyer", def: { ...base, zone: "kingdom", motion }, img, name: null, isSample: false, arrive: true });
    const first = probe.actors[0];
    if (!first) throw new Error("Ground flyer missing");
    const startX = first.x;
    const offsets: number[] = [];
    for (let frame = 0; frame < 1200; frame++) {
      advance(probe, 1);
      const line = pathY(areas, "kingdom", first.x / 390);
      if (line === null) throw new Error("Path missing");
      const feet = first.y + first.h / 2;
      expect(feet).toBeLessThanOrEqual(line * 844 + 0.001);
      expect(feet).toBeGreaterThan(line * 844 - first.h);
      offsets.push(first.y - first.baseY);
    }
    expect(first.x).not.toBe(startX);
    if (motion !== "rocket") expect(Math.max(...offsets) - Math.min(...offsets)).toBeGreaterThan(5);
    engine.stop(); vi.restoreAllMocks();
  });
  it("disperses 35 clustered swimmers while retaining motion", () => {
    const { engine, img, probe } = setup();
    const def = CHARACTERS.find((c) => c.motion === "swim");
    if (!def) throw new Error("Fish missing");
    for (let i = 0; i < 35; i++) engine.add({ id: `fish-${i}`, def, img, name: null, isSample: false, arrive: true });
    for (const a of probe.actors) { a.x = 640; a.baseY = a.y = 780; }
    advance(probe, 1800);
    expect(probe.actors).toHaveLength(35);
    expect(Math.max(...probe.actors.map((a) => a.x)) - Math.min(...probe.actors.map((a) => a.x))).toBeGreaterThan(700);
    expect(probe.actors.every((a) => Number.isFinite(a.y) && Math.abs(a.vx) > 0)).toBe(true);
    engine.stop(); vi.restoreAllMocks();
  });
  it("keeps walking depth close to a freehand path on a phone-sized screen", () => {
    const { engine, img, probe } = setup(390, 844);
    const areas: WorldAreas = { space: null, sky: null, ocean: null, kingdom: { top: 0, bottom: 1 }, groundLine: 0.8,
      paths: { kingdom: Array.from({ length: PATH_SAMPLES }, (_, i) => 0.75 + 0.05 * Math.sin(i / 32 * Math.PI * 2)) } };
    engine.setAreas(areas);
    const def = CHARACTERS.find((c) => c.motion === "knight");
    if (!def) throw new Error("Knight missing");
    for (let i = 0; i < 6; i++) engine.add({ id: `walker-${i}`, def, img, name: null, isSample: false, arrive: true });
    advance(probe, 1200);
    expect(new Set(probe.actors.map((a) => a.lane)).size).toBe(3);
    for (const a of probe.actors) {
      const line = pathY(areas, "kingdom", a.x / 390);
      if (line === null) throw new Error("Path missing");
      expect(a.baseY + a.h / 2).toBeCloseTo(line * 844 + a.lane, 5);
      expect(a.x).toBeGreaterThanOrEqual(a.w / 2);
      expect(a.x).toBeLessThanOrEqual(390 - a.w / 2);
    }
    engine.stop(); vi.restoreAllMocks();
  });
});