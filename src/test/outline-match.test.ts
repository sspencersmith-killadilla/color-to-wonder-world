import { describe, expect, it } from "vitest";
import { OUTLINE_MATCH_THRESHOLD, outlineNeedsReview, scoreOutline, shouldAutoApprove } from "@/lib/outline-match";
import type { Px } from "@/lib/image-processing";

function page(draw: (ink: (x: number, y: number, rgb?: [number, number, number]) => void) => void): Px {
  const width = 80, height = 80;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const ink = (x: number, y: number, rgb: [number, number, number] = [0, 0, 0]) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255;
  };
  draw(ink);
  return { data, width, height };
}

function rectangle(dx = 0): Px {
  return page((ink) => {
    for (let k = 15; k <= 65; k++) {
      for (let t = 0; t < 2; t++) {
        ink(k + dx, 15 + t); ink(k + dx, 64 + t);
        ink(15 + t + dx, k); ink(64 + t + dx, k);
      }
    }
  });
}

describe("outline matching", () => {
  it("accepts the same printed outline", () => {
    const result = scoreOutline(rectangle(), rectangle());
    expect(result.score).toBeGreaterThan(0.95);
    expect(result.matched).toBe(true);
  });

  it("tolerates a small corner-alignment offset", () => {
    expect(scoreOutline(rectangle(3), rectangle()).matched).toBe(true);
  });

  it("does not fail a matching sheet with dark coloring inside it", () => {
    const colored = page((ink) => {
      for (let y = 17; y < 64; y++) for (let x = 17; x < 64; x++) ink(x, y, [180, 30, 30]);
      for (let k = 15; k <= 65; k++) { ink(k, 15); ink(k, 64); ink(15, k); ink(64, k); }
    });
    expect(scoreOutline(colored, rectangle()).matched).toBe(true);
  });

  it("flags a different drawing as needing review", () => {
    const wrong = page((ink) => {
      for (let k = 10; k < 70; k++) { ink(k, k); ink(k, 79 - k); }
    });
    const result = scoreOutline(wrong, rectangle());
    expect(result.score).toBeLessThan(OUTLINE_MATCH_THRESHOLD);
    expect(result.matched).toBe(false);
  });
});

describe("outline review routing", () => {
  it("holds a mismatch when approval mode is off", () => {
    expect(shouldAutoApprove(false, 0.2)).toBe(false);
  });
  it("auto-approves a matching scan when approval mode is off", () => {
    expect(shouldAutoApprove(false, 0.9)).toBe(true);
  });
  it("holds every real scan when approval mode is on", () => {
    expect(shouldAutoApprove(true, 0.9)).toBe(false);
  });
  it("keeps demo submissions on their existing path", () => {
    expect(shouldAutoApprove(false, undefined)).toBe(true);
  });
  it("uses the shared score threshold", () => {
    expect(outlineNeedsReview(OUTLINE_MATCH_THRESHOLD - 0.01)).toBe(true);
    expect(outlineNeedsReview(OUTLINE_MATCH_THRESHOLD)).toBe(false);
  });
});
