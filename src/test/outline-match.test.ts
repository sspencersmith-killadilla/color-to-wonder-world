import { describe, expect, it } from "vitest";
import { OUTLINE_MATCH_THRESHOLD, cornerMarks, crossCharacterMismatch, outlineNeedsReview, paperShare, scoreCatalog, scoreOutline, sheetDoubt, shouldAutoApprove, standoutNeeded, notASheetReason } from "@/lib/outline-match";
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


describe("strict outline matching", () => {
  it("scores dense scribbles below a real sheet", () => {
    const scribble = page((ink) => {
      for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
        if ((x + y) % 8 < 3) ink(x, y);
      }
    });
    expect(scoreOutline(scribble, rectangle()).score).toBeLessThan(scoreOutline(rectangle(), rectangle()).score);
  });
  it("rejects a solid black photo", () => {
    const black = page((ink) => {
      for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) ink(x, y);
    });
    expect(scoreOutline(black, rectangle()).score).toBe(0);
  });
  it("does not count saturated dark fills as printed strokes", () => {
    const fill = page((ink) => {
      for (let y = 10; y < 70; y++) for (let x = 10; x < 70; x++) ink(x, y, [20, 40, 120]);
    });
    expect(scoreOutline(fill, rectangle()).matched).toBe(false);
  });
  it("finds the correct alternate character in the full catalog", () => {
    const diagonal = page((ink) => {
      for (let k = 10; k < 70; k++) { ink(k, k); ink(k, 79 - k); }
    });
    const result = scoreCatalog(rectangle(), "flying-animal", [
      { id: "flying-animal", pixels: diagonal },
      { id: "staff-added-character", pixels: rectangle() },
    ]);
    expect(result.bestCharacterId).toBe("staff-added-character");
    expect(result.bestScore).toBe(1);
    expect(result.matched).toBe(false);
  });
  it("holds a better-character match even when the selected score passes", () => {
    const wrong = crossCharacterMismatch("dragon", 0.3, "bird", 0.9);
    expect(wrong).toBe(true);
    expect(shouldAutoApprove(false, 0.91, wrong)).toBe(false);
  });
  it("does not accuse a character on an ambiguous near-tie", () => {
    expect(crossCharacterMismatch("dragon", 0.94, "bird", 0.96)).toBe(false);
  });
  it("does not suggest a weak alternative", () => {
    expect(crossCharacterMismatch("dragon", 0.1, "bird", 0.2)).toBe(false);
  });
  it("holds a 24% match and auto-approves a 25% match when automatic approval is enabled", () => {
    expect(shouldAutoApprove(false, 0.24)).toBe(false);
    expect(shouldAutoApprove(false, 0.25)).toBe(true);
  });
  it("flags only an alternative fifteen percentage points better", () => {
    expect(crossCharacterMismatch("dragon", 0.5, "bird", 0.65)).toBe(true);
    expect(crossCharacterMismatch("dragon", 0.5, "bird", 0.64)).toBe(false);
  });
  it("accepts matching strokes with crayon colored outside the character", () => {
    const scan = rectangle();
    for (let y = 2; y < 10; y++) for (let x = 2; x < 70; x++) {
      const i = (y * scan.width + x) * 4;
      scan.data[i] = 20; scan.data[i + 1] = 40; scan.data[i + 2] = 120;
    }
    expect(scoreOutline(scan, rectangle()).matched).toBe(true);
  });
  it("scores a missing local detail lower than a complete sheet", () => {
    const reference = rectangle(), scan = rectangle();
    for (let y = 21; y < 29; y++) for (let x = 21; x < 29; x++) {
      if (x !== 21 && x !== 28 && y !== 21 && y !== 28) continue;
      const i = (y * reference.width + x) * 4;
      reference.data[i] = 0; reference.data[i + 1] = 0; reference.data[i + 2] = 0;
    }
    expect(scoreOutline(scan, reference).score).toBeLessThan(scoreOutline(rectangle(), rectangle()).score);
  });
  it("accepts a phone photo whose parts are shifted by different amounts", () => {
    const bent = page((ink) => {
      for (let k = 15; k <= 65; k++) for (let t = 0; t < 2; t++) {
        ink(k, 15 + t); ink(k + 5, 64 + t); ink(15 + t, k); ink(69 + t, k);
      }
    });
    expect(scoreOutline(bent, rectangle()).matched).toBe(true);
  });
});

describe("ordinary photos are not coloring sheets", () => {
  const shapes = (): { id: string; pixels: Px }[] => [
    { id: "box", pixels: rectangle() },
    { id: "cross", pixels: page((ink) => { for (let k = 10; k < 70; k++) { ink(k, k); ink(k, 79 - k); } }) },
    { id: "bars", pixels: page((ink) => { for (let k = 10; k < 70; k++) { ink(k, 25); ink(k, 40); ink(k, 55); } }) },
    { id: "posts", pixels: page((ink) => { for (let k = 10; k < 70; k++) { ink(25, k); ink(40, k); ink(55, k); } }) },
    { id: "steps", pixels: page((ink) => { for (let k = 10; k < 70; k++) { ink(k, 10 + Math.floor(k / 10) * 8); ink(10 + Math.floor(k / 10) * 8, k); } }) },
  ];
  const texture = () => page((ink) => {
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) if ((x * 7 + y * 13) % 11 < 3) ink(x, y);
  });

  it("a real sheet stands out from the other sheets in the catalog", () => {
    const result = scoreCatalog(rectangle(), "box", shapes());
    expect(result.standout).toBeGreaterThan(0.5);
    expect(sheetDoubt({ standout: result.standout, paper: 0.8, corners: 4 })).toBe(false);
  });
  it("photo texture overlaps every sheet about equally, so it is held", () => {
    const result = scoreCatalog(texture(), "box", shapes());
    expect(result.score).toBeGreaterThanOrEqual(OUTLINE_MATCH_THRESHOLD);
    expect(result.standout).toBeLessThan(0.12);
    expect(sheetDoubt({ standout: result.standout, paper: 0.5, corners: 0 })).toBe(true);
  });
  it("holds a 11-point lead without corner brackets and passes a 12-point lead", () => {
    expect(sheetDoubt({ standout: 0.11, paper: 0.5, corners: 0 })).toBe(true);
    expect(sheetDoubt({ standout: 0.12, paper: 0.5, corners: 0 })).toBe(false);
  });
  it("accepts a heavily scribbled sheet with a small lead when three corner brackets show", () => {
    expect(sheetDoubt({ standout: 0.05, paper: 0.4, corners: 3 })).toBe(false);
    expect(sheetDoubt({ standout: 0.05, paper: 0.4, corners: 2 })).toBe(true);
    expect(sheetDoubt({ standout: 0.04, paper: 0.4, corners: 4 })).toBe(true);
  });
  it("holds a picture with almost no blank paper", () => {
    expect(sheetDoubt({ standout: 0.4, paper: 0.11, corners: 4 })).toBe(true);
    expect(sheetDoubt({ standout: 0.4, paper: 0.12, corners: 4 })).toBe(false);
  });
  it("asks a borderline score (photos and doodles reach these) for the full 12-point lead", () => {
    expect(standoutNeeded(0.25)).toBe(0.12);
    expect(standoutNeeded(0.35)).toBe(0.12);
    expect(sheetDoubt({ standout: 0.11, paper: 0.5, corners: 0 }, 0.35)).toBe(true);
  });
  it("lets a 52% outline match through with a small lead and no corner brackets", () => {
    expect(sheetDoubt({ standout: 0.04, paper: 0.5, corners: 0 }, 0.52)).toBe(false);
    expect(sheetDoubt({ standout: 0.04, paper: 0.5, corners: 0 }, 0.4)).toBe(true);
  });
  it("needs only a 2-point lead once the outline clearly matches (55% and up)", () => {
    expect(standoutNeeded(0.55)).toBe(0.02);
    expect(standoutNeeded(0.9)).toBe(0.02);
    expect(sheetDoubt({ standout: 0.02, paper: 0.5, corners: 0 }, 0.575)).toBe(false);
    expect(sheetDoubt({ standout: 0.01, paper: 0.5, corners: 0 }, 0.575)).toBe(true);
  });
  it("still holds a clear match that has almost no blank paper", () => {
    expect(sheetDoubt({ standout: 0.4, paper: 0.11, corners: 4 }, 0.8)).toBe(true);
  });
  it("tells staff which measurements held the picture", () => {
    expect(notASheetReason({ standout: 0.03, paper: 0.4, corners: 2 }))
      .toBe("This may be a photo of something else, not the coloring sheet. (lead over other sheets 3%, blank paper 40%, corner marks 2 of 4)");
  });
  it("relies on the corner brackets when the catalog is too small to compare", () => {
    expect(scoreCatalog(rectangle(), "box", shapes().slice(0, 2)).standout).toBeUndefined();
    expect(sheetDoubt({ paper: 0.8, corners: 4 })).toBe(false);
    expect(sheetDoubt({ paper: 0.8, corners: 1 })).toBe(true);
  });
  it("measures blank paper on a sheet and little of it on a full-colour picture", () => {
    expect(paperShare(rectangle())).toBeGreaterThan(0.9);
    const picture = page((ink) => {
      for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
        if (x < 4 && y < 40) continue; // a small bright highlight
        ink(x, y, [(x * 3) % 256, 90 + (y % 60), 200 - x * 2]);
      }
    });
    expect(paperShare(picture)).toBeLessThan(0.12);
  });
  it("counts the four printed corner brackets and none on a plain picture", () => {
    const sheet = page((ink) => {
      for (const [cx, cy, dx, dy] of [[5, 5, 1, 1], [74, 5, -1, 1], [74, 74, -1, -1], [5, 74, 1, -1]] as const) {
        for (let k = 0; k < 12; k++) for (let t = 0; t < 3; t++) { ink(cx + dx * k, cy + dy * t); ink(cx + dx * t, cy + dy * k); }
      }
    });
    expect(cornerMarks(sheet)).toBe(4);
    expect(cornerMarks(rectangle())).toBe(0);
    expect(cornerMarks(texture())).toBe(0);
  });
});
