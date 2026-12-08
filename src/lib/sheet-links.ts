/** Preview sheets must link to the public site, not the editor's sign-in wall.
 * Other origins stay unchanged so self-hosted copies remain independent. */
export function sheetScanUrl(origin: string, character: string, screen = "main"): string {
  const url = new URL("/scan", origin);
  if (url.hostname === "id-preview--83245c73-328d-421d-b8dc-2ebd204e2914.lovable.app") {
    url.host = "storyworldlive.shrinkify.org";
    url.protocol = "https:";
  }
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