/** Current date (YYYY-MM-DD) and time (HH:MM) in an IANA time zone. */
export function localParts(timeZone: string, now = new Date()): { date: string; hm: string } {
  let tz = timeZone;
  try { new Intl.DateTimeFormat("en-CA", { timeZone: tz }); } catch { tz = "UTC"; }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hm: `${get("hour")}:${get("minute")}` };
}

/** True when the nightly cleanup is due: past closing time and not yet run today. */
export function cleanupDue(nowHm: string, today: string, cleanupTime: string, lastCleanupDate: string | null): boolean {
  return nowHm >= cleanupTime && lastCleanupDate !== today;
}
