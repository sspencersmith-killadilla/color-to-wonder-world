// Bold line art for each character, drawn in a 400x400 box. Colour slots are
// written as {c0}, {c1}, ... and default to white for printing.
// Characters that move sideways face RIGHT; the world engine flips them.

const STROKE = 'stroke="#111" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';

export const ART: Record<string, string> = {
  fish: `
<path d="M118 200 L38 122 L58 200 L38 278 Z" fill="{c1}"/>
<path d="M175 122 Q225 40 292 128 Z" fill="{c1}"/>
<path d="M190 278 Q215 335 262 272 Z" fill="{c1}"/>
<ellipse cx="215" cy="200" rx="125" ry="86" fill="{c0}"/>
<path d="M165 127 Q140 200 165 273 L198 284 Q172 200 198 116 Z" fill="{c2}"/>
<path d="M235 116 Q212 200 235 284 L258 280 Q236 200 258 120 Z" fill="{c2}"/>
<circle cx="292" cy="180" r="20" fill="#fff"/><circle cx="297" cy="180" r="8" fill="#111"/>
<path d="M300 228 Q318 240 332 224" fill="none"/>`,
  rocket: `
<path d="M100 160 L62 92 L170 160 Z" fill="{c1}"/>
<path d="M100 240 L62 308 L170 240 Z" fill="{c1}"/>
<rect x="56" y="176" width="34" height="48" rx="6" fill="{c3}"/>
<path d="M88 158 L262 158 Q300 158 300 200 Q300 242 262 242 L88 242 Z" fill="{c0}"/>
<path d="M262 158 Q360 200 262 242 Q300 200 262 158 Z" fill="{c1}"/>
<path d="M262 158 Q362 200 262 242" fill="{c1}"/>
<circle cx="200" cy="200" r="27" fill="{c2}"/>
<path d="M120 172 L120 228" fill="none"/>`,
  planet: `
<g transform="rotate(-16 200 200)">
<path fill-rule="evenodd" d="M30 200 A170 52 0 1 0 370 200 A170 52 0 1 0 30 200 Z M82 200 A118 28 0 1 1 318 200 A118 28 0 1 1 82 200 Z" fill="{c1}"/>
</g>
<circle cx="200" cy="200" r="98" fill="{c0}"/>
<path d="M108 168 Q200 140 292 168 L298 196 Q200 168 102 196 Z" fill="{c2}"/>
<path d="M104 232 Q200 210 296 232 L286 256 Q200 238 114 256 Z" fill="{c2}"/>
<g transform="rotate(-16 200 200)"><clipPath id="pf"><rect x="0" y="200" width="400" height="200"/></clipPath>
<path clip-path="url(#pf)" fill-rule="evenodd" d="M30 200 A170 52 0 1 0 370 200 A170 52 0 1 0 30 200 Z M82 200 A118 28 0 1 1 318 200 A118 28 0 1 1 82 200 Z" fill="{c1}"/>
</g>`,
  bird: `
<path d="M112 205 L38 168 L52 248 Z" fill="{c2}"/>
<path d="M178 290 L172 330 M212 292 L214 332" fill="none"/>
<ellipse cx="195" cy="215" rx="100" ry="74" fill="{c0}"/>
<ellipse cx="218" cy="248" rx="58" ry="32" fill="{c2}"/>
<circle cx="280" cy="162" r="52" fill="{c0}"/>
<path d="M326 148 L372 166 L326 184 Z" fill="{c3}"/>
<path d="M140 205 Q185 132 250 200 Q200 252 140 205 Z" fill="{c1}"/>
<circle cx="292" cy="152" r="10" fill="#111"/>`,
  knight: `
<rect x="158" y="282" width="34" height="74" rx="10" fill="{c0}"/>
<rect x="210" y="282" width="34" height="74" rx="10" fill="{c0}"/>
<rect x="150" y="350" width="48" height="22" rx="10" fill="{c3}"/>
<rect x="206" y="350" width="48" height="22" rx="10" fill="{c3}"/>
<rect x="263" y="70" width="20" height="190" rx="6" fill="{c4}"/>
<rect x="245" y="250" width="56" height="16" rx="6" fill="{c3}"/>
<rect x="142" y="158" width="118" height="134" rx="24" fill="{c1}"/>
<path d="M201 176 L201 270 M164 214 L238 214" fill="none"/>
<circle cx="272" cy="270" r="18" fill="{c0}"/>
<path d="M200 22 Q236 10 246 50 Q222 40 206 58 Z" fill="{c2}"/>
<circle cx="200" cy="108" r="58" fill="{c0}"/>
<rect x="160" y="98" width="80" height="18" rx="8" fill="#111"/>
<path d="M200 58 L200 92" fill="none"/>
<path d="M126 182 L188 182 L188 248 Q157 290 126 248 Z" fill="{c2}"/>
<path d="M157 200 L157 256 M138 222 L176 222" fill="none"/>`,
  princess: `
<path d="M200 160 L92 360 Q200 384 308 360 Z" fill="{c0}"/>
<path d="M112 322 Q200 344 288 322" fill="none"/>
<path d="M166 160 L234 160 L244 220 L156 220 Z" fill="{c1}"/>
<path d="M162 172 Q122 222 132 260" fill="none"/>
<path d="M238 172 Q278 222 268 260" fill="none"/>
<circle cx="132" cy="266" r="12" fill="{c4}"/><circle cx="268" cy="266" r="12" fill="{c4}"/>
<path d="M142 104 Q140 40 200 40 Q260 40 258 104 L268 178 Q236 168 232 120 L168 120 Q164 168 132 178 Z" fill="{c3}"/>
<circle cx="200" cy="110" r="48" fill="{c4}"/>
<path d="M160 64 L170 24 L186 50 L200 16 L214 50 L230 24 L240 64 Z" fill="{c2}"/>
<circle cx="183" cy="106" r="6" fill="#111"/><circle cx="217" cy="106" r="6" fill="#111"/>
<path d="M186 130 Q200 142 214 130" fill="none"/>`,
  dragon: `
<path d="M108 238 Q48 262 30 206 Q66 236 98 214 Z" fill="{c0}"/>
<path d="M30 206 L18 182 L44 196 Z" fill="{c3}"/>
<path d="M150 290 L146 326 L172 326 L176 288 Z M220 290 L218 326 L244 326 L246 288 Z" fill="{c0}"/>
<ellipse cx="195" cy="232" rx="104" ry="64" fill="{c0}"/>
<ellipse cx="210" cy="256" rx="64" ry="30" fill="{c2}"/>
<path d="M160 196 L112 58 L196 118 L248 50 L246 196 Z" fill="{c1}"/>
<path d="M152 168 L196 118 M246 150 L232 104" fill="none"/>
<path d="M250 210 Q262 160 292 140 L320 180 Q286 196 282 226 Z" fill="{c0}"/>
<path d="M292 104 L282 70 L308 96 Z M320 102 L326 68 L338 104 Z" fill="{c3}"/>
<circle cx="310" cy="132" r="40" fill="{c0}"/>
<ellipse cx="348" cy="148" rx="34" ry="24" fill="{c0}"/>
<circle cx="314" cy="122" r="9" fill="#111"/>
<path d="M332 162 Q350 172 366 158" fill="none"/>
<circle cx="360" cy="140" r="3" fill="#111"/>`,
};

export function renderArt(key: string, colors?: readonly string[]): string {
  const body = (ART[key] ?? "").replace(/\{c(\d)\}/g, (_m, i: string) =>
    colors ? (colors[Number(i)] ?? "#ffffff") : "#ffffff",
  );
  return `<g ${STROKE}>${body}</g>`;
}

/** Standalone SVG of just the character (no page), for demo cutouts and samples. */
export function characterSvg(key: string, colors?: readonly string[], size = 400): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 400 400">${renderArt(key, colors)}</svg>`;
}
