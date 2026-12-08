import { describe, expect, it } from "vitest";
import { scanSearch, sheetScanUrl } from "@/lib/sheet-links";

describe("Printed sheet scanner links", () => {
  it("sends preview-printed sheets to the public scanner without losing their character or room", () => {
    expect(sheetScanUrl("https://id-preview--83245c73-328d-421d-b8dc-2ebd204e2914.lovable.app", "dragon", "story-room"))
      .toBe("https://storyworldlive.shrinkify.org/scan?character=dragon&screen=story-room");
  });
  it("sends sheets printed on the published Lovable address to the custom domain", () => {
    expect(sheetScanUrl("https://color-to-wonder-world.lovable.app", "fish", "main"))
      .toBe("https://storyworldlive.shrinkify.org/scan?character=fish&screen=main");
  });
  it("keeps custom-domain sheets on the secure public scanner", () => {
    expect(sheetScanUrl("http://storyworldlive.shrinkify.org", "dragon", "story-room"))
      .toBe("https://storyworldlive.shrinkify.org/scan?character=dragon&screen=story-room");
  });
  it("selects the printed character", () => {
    const url = new URL(sheetScanUrl("https://library.example.org", "dragon"));
    expect(scanSearch(Object.fromEntries(url.searchParams)).character).toBe("dragon");
  });
  it("targets the screen the sheets were printed for", () => {
    const url = new URL(sheetScanUrl("https://library.example.org", "fish", "story-room"));
    expect(scanSearch(Object.fromEntries(url.searchParams)).screen).toBe("story-room");
  });
  it("defaults to Main", () => {
    expect(new URL(sheetScanUrl("https://library.example.org", "fish")).searchParams.get("screen")).toBe("main");
  });
  it("keeps self-hosted sheets on their own site", () => {
    expect(new URL(sheetScanUrl("https://city.example.org/templates", "fish")).origin).toBe("https://city.example.org");
  });
  it("ignores non-string scanner parameters", () => {
    expect(scanSearch({ screen: 1, character: ["dragon"] })).toEqual({});
  });
});