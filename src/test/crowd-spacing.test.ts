import { describe, expect, it } from "vitest";
import { leastCrowdedPosition, separationForce, type CrowdBody } from "@/lib/crowd-spacing";

const body = (id: string, x: number, vx = 0): CrowdBody => ({ id, x, y: 200, w: 100, h: 100, vx, vy: 0 });
describe("smooth crowd spacing", () => {
  it("starts avoiding an approaching character before their artwork overlaps", () => {
    const a = body("a", 100, 40), b = body("b", 270, -40);
    expect(separationForce(a, b, true).x).toBeGreaterThan(0);
    expect(separationForce(a, b, true).x).toBeLessThanOrEqual(80);
  });
  it("separates coincident centers instead of leaving a stuck cluster", () => {
    expect(separationForce(body("a", 100), body("b", 100), true).x).toBe(80);
    expect(separationForce(body("b", 100), body("a", 100), true).x).toBe(-80);
  });
  it("preserves cruise speed and never pushes walkers vertically", () => {
    const a = body("a", 100, 35), b = body("b", 160, -35);
    expect(separationForce(a, b, true).y).toBe(0);
    expect(a.vx).toBe(35);
    expect(b.vx).toBe(-35);
  });
  it("lets distant characters animate without a spacing force", () => {
    expect(separationForce(body("a", 100), body("b", 500), false)).toEqual({ x: 0, y: 0 });
  });
  it("spawns in the most open part of the habitat", () => {
    expect(leastCrowdedPosition([{ x: 110, y: 200 }, { x: 500, y: 200 }],
      [body("a", 100)], { w: 100, h: 100 }, true)).toEqual({ x: 500, y: 200 });
  });
  it("steers flying and swimming actors vertically without changing their animation", () => {
    const a = body("a", 100), b = { ...body("b", 130), y: 240 };
    expect(separationForce(a, b, false).y).toBeGreaterThan(0);
  });
});