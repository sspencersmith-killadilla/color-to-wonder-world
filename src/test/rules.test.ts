import { describe, expect, it } from "vitest";
import { checkName } from "@/lib/name-filter";
import { cleanupDue } from "@/lib/local-time";
import { removeBackground, removePaper, warpQuad, type Px } from "@/lib/image-processing";

describe("first name rules", () => {
  it("allows a blank name", () => expect(checkName("  ")).toEqual({ ok: true, name: null }));
  it("accepts letters and capitalizes", () => expect(checkName("leo")).toEqual({ ok: true, name: "Leo" }));
  it("rejects more than 16 characters", () => expect(checkName("abcdefghijklmnopq").ok).toBe(false));
  it("rejects numbers and spaces", () => { expect(checkName("Leo1").ok).toBe(false); expect(checkName("Leo Bo").ok).toBe(false); });
  it("blocks filtered words", () => expect(checkName("Poopy").ok).toBe(false));
});

describe("nightly cleanup timing", () => {
  it("runs after closing time once per day", () => {
    expect(cleanupDue("21:05", "2026-12-03", "21:00", "2026-12-02")).toBe(true);
    expect(cleanupDue("21:05", "2026-12-03", "21:00", "2026-12-03")).toBe(false);
    expect(cleanupDue("20:59", "2026-12-03", "21:00", null)).toBe(false);
  });
});

function solid(w: number, h: number, rgb: [number, number, number]): Px {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255; }
  return { data, width: w, height: h };
}

describe("paper removal", () => {
  it("makes white paper transparent and keeps colored ink opaque", () => {
    expect(removePaper(solid(2, 2, [250, 250, 248]), 50).data[3]).toBe(0);
    expect(removePaper(solid(2, 2, [255, 80, 40]), 50).data[3]).toBe(255);
    expect(removePaper(solid(2, 2, [20, 20, 20]), 50).data[3]).toBe(255);
  });
  it("warps an axis-aligned quad to the same pixels", () => {
    const src = solid(10, 10, [10, 200, 30]);
    const out = warpQuad(src, [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }], 5, 5);
    expect([out.data[0], out.data[1], out.data[2]]).toEqual([10, 200, 30]);
  });
});

import { customToDef, mergeCatalog, CHARACTERS } from "@/lib/characters/registry";
import { getTheme } from "@/lib/themes";

describe("staff-added characters", () => {
  const row = { id: "c-turtle-abc123", label: "Friendly Turtle", zone: "ocean", motion: "swim", size: 0.12, artData: "data:image/png;base64,iVBORw0KGgo=" };
  it("accepts base64 PNG line art", () => expect(customToDef(row)?.zone).toBe("ocean"));
  it("rejects art that isn't a base64 image (no injected markup)", () => {
    expect(customToDef({ ...row, artData: 'data:image/svg+xml;utf8,<svg onload="x">' })).toBeNull();
    expect(customToDef({ ...row, artData: 'data:image/png;base64,AAA" onload="x' })).toBeNull();
  });
  it("rejects unknown zones", () => expect(customToDef({ ...row, zone: "lava" })).toBeNull());
  it("keeps built-ins first and adds valid customs", () => {
    const all = mergeCatalog([row, { ...row, id: "c-bad", zone: "lava" }]);
    expect(all.length).toBe(CHARACTERS.length + 1);
  });
});

describe("world themes", () => {
  it("falls back to Storybook Classic for an unknown theme", () => expect(getTheme("nope").id).toBe("storybook"));
});

import { allowedInWorld } from "@/lib/world-rules";
describe("character worlds", () => {
  it("shows a character everywhere when no worlds are chosen", () => {
    expect(allowedInWorld({}, "fish", "outer-space")).toBe(true);
  });
  it("hides a character from worlds staff turned off", () => {
    const map = { fish: ["ocean-reef"] };
    expect(allowedInWorld(map, "fish", "outer-space")).toBe(false);
    expect(allowedInWorld(map, "fish", "ocean-reef")).toBe(true);
  });
});

describe("background removal", () => {
  // 20x20 white page with a black square outline (5..14) and a stray dark speck
  const page = (): Px => {
    const w = 20, h = 20, data = new Uint8ClampedArray(w * h * 4).fill(255);
    const ink = (x: number, y: number) => { const i = (y * w + x) * 4; data[i] = data[i + 1] = data[i + 2] = 0; };
    for (let k = 5; k <= 14; k++) { ink(k, 5); ink(k, 14); ink(5, k); ink(14, k); }
    ink(1, 1);
    return { data, width: w, height: h };
  };
  const alpha = (p: Px, x: number, y: number) => p.data[(y * p.width + x) * 4 + 3];
  it("keeps uncoloured white inside a closed outline", () => {
    expect(alpha(removeBackground(page(), 50), 9, 9)).toBe(255);
  });
  it("makes outside paper transparent", () => {
    expect(alpha(removeBackground(page(), 50), 2, 17)).toBe(0);
  });
  it("erases tiny specks outside the drawing", () => {
    expect(alpha(removeBackground(page(), 50), 1, 1)).toBe(0);
  });
});

import { lifetimeCutoff } from "@/lib/world.server";
describe("character time limit", () => {
  it("keeps characters approved within the last 5 minutes", () => {
    const now = Date.parse("2026-12-04T12:00:00Z");
    expect(lifetimeCutoff(5, now)).toBe("2026-12-04T11:55:00.000Z");
  });
});

import { charactersOnScreen } from "@/lib/world-rules";
describe("charactersOnScreen", () => {
  const now = Date.parse("2026-12-04T12:00:00Z");
  const at = (m: number) => new Date(now - m * 60_000).toISOString();
  const sky = Array.from({ length: 11 }, (_, i) => ({ id: `s${i}`, zone: "sky", approvedAt: at(11 - i) }));
  const zoneOf = (c: { zone: string }) => c.zone;
  it("11th sky character bumps the first when the limit is 10", () => {
    const r = charactersOnScreen(sky, { minutes: 0, zoneLimit: 10, zoneOf, now });
    expect(r).toHaveLength(10);
    expect(r.map((c) => c.id)).not.toContain("s0");
  });
  it("limit counts each area separately", () => {
    const r = charactersOnScreen([...sky, { id: "o", zone: "ocean", approvedAt: at(30) }], { minutes: 0, zoneLimit: 10, zoneOf, now });
    expect(r.map((c) => c.id)).toContain("o");
  });
  it("0 minutes means no time limit; 5 minutes drops older ones", () => {
    expect(charactersOnScreen(sky, { minutes: 0, zoneLimit: 0, zoneOf, now })).toHaveLength(11);
    expect(charactersOnScreen(sky, { minutes: 5, zoneLimit: 0, zoneOf, now }).map((c) => c.id)).toEqual(["s7", "s8", "s9", "s10"]);
  });
});
