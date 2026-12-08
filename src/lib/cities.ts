/** Client-safe city helpers. A staff credential is "pin" for the main city or "city:pin" for any other. */
export const CITY_ID = /^[a-z][a-z0-9-]{1,30}$/;

export function splitCredential(credential: string): { city: string; pin: string } {
  const i = credential.indexOf(":");
  return i < 0 ? { city: "main", pin: credential } : { city: credential.slice(0, i), pin: credential.slice(i + 1) };
}

export function staffCredential(city: string | undefined, pin: string): string {
  return !city || city === "main" ? pin : `${city}:${pin}`;
}

/** "Austin Public Library" -> "austin-public-library" (web name for /staff?city=…). */
export function cityIdFromName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/^[^a-z]+/, "").slice(0, 30);
}
