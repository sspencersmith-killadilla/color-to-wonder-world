// First-name rules for patrons: optional, letters only, max 16, basic word filter.
export const NAME_MAX = 16;

const BLOCKED = [
  "poop", "butt", "fart", "stupid", "idiot", "dumb", "hate", "kill", "dead", "sex", "porn",
  "fuck", "shit", "bitch", "damn", "hell", "crap", "piss", "dick", "cock", "pussy", "ass",
  "nazi", "slut", "whore", "fag", "nigg", "retard", "boob", "penis", "vagina",
];

export type NameCheck = { ok: true; name: string | null } | { ok: false; reason: string };

export function checkName(raw: string): NameCheck {
  const name = raw.trim();
  if (name === "") return { ok: true, name: null };
  if (name.length > NAME_MAX) return { ok: false, reason: `Please use ${NAME_MAX} letters or fewer.` };
  if (!/^\p{L}+$/u.test(name)) return { ok: false, reason: "Letters only, please — no numbers, spaces or symbols." };
  const lower = name.toLowerCase();
  if (BLOCKED.some((w) => lower.includes(w))) return { ok: false, reason: "Let's pick a different name." };
  return { ok: true, name: name.charAt(0).toUpperCase() + name.slice(1) };
}
