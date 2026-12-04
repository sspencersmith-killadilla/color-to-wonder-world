/** Printed links use the printing browser's origin so self-hosted copies stay local. */
export function sheetScanUrl(origin: string, character: string, screen = "main"): string {
  const url = new URL("/scan", origin);
  url.searchParams.set("character", character);
  url.searchParams.set("screen", screen);
  return url.toString();
}

export function scanSearch(s: Record<string, unknown>): { screen?: string; character?: string } {
  return {
    ...(typeof s["screen"] === "string" ? { screen: s["screen"] } : {}),
    ...(typeof s["character"] === "string" ? { character: s["character"] } : {}),
  };
}