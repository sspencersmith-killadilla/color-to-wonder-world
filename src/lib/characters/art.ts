// Storybook line art (bold outer outlines, thinner detail lines) for each character, drawn in a 400x400 box. Colour slots are
// written as {c0}, {c1}, ... and default to white for printing.
// Characters that move sideways face RIGHT; the world engine flips them.

const STROKE = 'stroke="#111" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';

export const ART: Record<string, string> = {
  fish: `
<clipPath id="sw-fish"><path d="M110 200 C130 130 230 105 300 140 C340 160 360 185 362 200 C360 220 340 245 300 262 C230 295 130 270 110 200 Z"/></clipPath>
<path d="M122 200 C92 170 62 132 34 118 C50 158 54 182 62 200 C54 218 50 242 34 282 C62 268 92 230 122 200 Z" fill="{c1}"/>
<path d="M112 200 L60 150 M112 200 L66 200 M112 200 L60 250" fill="none" stroke-width="5"/>
<path d="M160 132 C175 72 240 60 292 112 C262 112 222 120 160 132 Z" fill="{c1}"/>
<path d="M192 124 L202 90 M226 118 L240 84 M258 114 L270 94" fill="none" stroke-width="5"/>
<path d="M196 278 C206 322 248 334 270 300 Z" fill="{c1}"/>
<path d="M110 200 C130 130 230 105 300 140 C340 160 360 185 362 200 C360 220 340 245 300 262 C230 295 130 270 110 200 Z" fill="{c0}"/>
<g clip-path="url(#sw-fish)">
<path d="M175 110 C152 165 152 240 178 295 L212 295 C186 240 186 165 210 110 Z" fill="{c2}"/>
<path d="M250 105 C230 160 230 240 252 295 L278 295 C258 240 258 165 278 105 Z" fill="{c2}"/>
</g>
<path d="M110 200 C130 130 230 105 300 140 C340 160 360 185 362 200 C360 220 340 245 300 262 C230 295 130 270 110 200 Z" fill="none"/>
<path d="M284 158 C268 188 268 214 286 242" fill="none" stroke-width="6"/>
<path d="M140 196 q10 10 20 0 M140 216 q10 10 20 0 M224 172 q8 8 16 0 M224 228 q8 8 16 0" fill="none" stroke-width="4"/>
<path d="M232 214 C252 232 258 250 242 264 C224 250 218 230 232 214 Z" fill="{c1}"/>
<circle cx="314" cy="182" r="22" fill="#fff"/><circle cx="318" cy="183" r="11" fill="#111"/>
<circle cx="322" cy="178" r="4" fill="#fff" stroke="none"/>
<path d="M336 216 C344 224 354 223 358 212" fill="none" stroke-width="6"/>
<circle cx="374" cy="146" r="9" fill="#fff" stroke-width="5"/><circle cx="386" cy="114" r="6" fill="#fff" stroke-width="4"/>`,
  rocket: `
<path d="M62 182 C42 168 26 184 8 200 C26 216 42 232 62 218 Z" fill="{c1}"/>
<path d="M62 192 C50 188 40 194 32 200 C40 206 50 212 62 208 Z" fill="#fff" stroke-width="5"/>
<path d="M172 154 C152 112 122 88 78 78 C92 110 98 135 100 160 Z" fill="{c1}"/>
<path d="M172 246 C152 288 122 312 78 322 C92 290 98 265 100 240 Z" fill="{c1}"/>
<path d="M86 174 L60 164 L60 236 L86 226 Z" fill="{c3}"/>
<path d="M84 160 C140 144 230 140 280 160 C300 172 300 228 280 240 C230 260 140 256 84 240 Z" fill="{c0}"/>
<path d="M280 160 C320 165 355 185 374 200 C355 215 320 235 280 240 C292 215 292 185 280 160 Z" fill="{c1}"/>
<path d="M122 151 C112 180 112 220 122 249" fill="none" stroke-width="6"/>
<path d="M140 200 L100 200" fill="none" stroke-width="6"/>
<circle cx="214" cy="200" r="36" fill="{c3}"/><circle cx="214" cy="200" r="23" fill="{c2}"/>
<path d="M202 192 Q206 182 218 182" fill="none" stroke-width="5"/>
<circle cx="152" cy="168" r="4" fill="#111" stroke="none"/><circle cx="152" cy="232" r="4" fill="#111" stroke="none"/>
<circle cx="262" cy="166" r="4" fill="#111" stroke="none"/><circle cx="262" cy="234" r="4" fill="#111" stroke="none"/>
<path d="M326 70 L330 82 L342 86 L330 90 L326 102 L322 90 L310 86 L322 82 Z" fill="#fff" stroke-width="4"/>
<path d="M346 300 L349 309 L358 312 L349 315 L346 324 L343 315 L334 312 L343 309 Z" fill="#fff" stroke-width="4"/>`,
  planet: `
<g transform="rotate(-18 200 200)"><path d="M30 200 A170 48 0 0 1 370 200 L320 200 A120 26 0 0 0 80 200 Z" fill="{c1}"/></g>
<clipPath id="sw-planet"><circle cx="200" cy="200" r="100"/></clipPath>
<circle cx="200" cy="200" r="100" fill="{c0}"/>
<g clip-path="url(#sw-planet)">
<path d="M90 140 C150 125 250 125 310 140 L310 168 C250 152 150 152 90 168 Z" fill="{c2}"/>
<path d="M90 222 C150 207 250 207 310 222 L310 250 C250 234 150 234 90 250 Z" fill="{c2}"/>
</g>
<circle cx="200" cy="200" r="100" fill="none"/>
<ellipse cx="160" cy="194" rx="15" ry="9" fill="none" stroke-width="5"/>
<ellipse cx="246" cy="190" rx="10" ry="6" fill="none" stroke-width="5"/>
<path d="M132 146 Q146 124 172 116" fill="none" stroke-width="6"/>
<g transform="rotate(-18 200 200)">
<path d="M30 200 A170 48 0 0 0 370 200 L320 200 A120 26 0 0 1 80 200 Z" fill="{c1}"/>
<path d="M55 200 A145 37 0 0 0 345 200" fill="none" stroke-width="5"/>
</g>
<path d="M68 52 Q72 70 90 74 Q72 78 68 96 Q64 78 46 74 Q64 70 68 52 Z" fill="{c2}" stroke-width="6"/>
<path d="M336 300 Q339 314 352 317 Q339 320 336 334 Q333 320 320 317 Q333 314 336 300 Z" fill="{c2}" stroke-width="5"/>
<circle cx="340" cy="70" r="7" fill="#fff" stroke-width="4"/><circle cx="72" cy="330" r="6" fill="#fff" stroke-width="4"/>`,
  bird: `
<clipPath id="sw-bird"><path d="M118 215 C120 160 170 128 225 130 C230 100 255 85 285 88 C325 92 345 125 338 160 C334 190 310 205 300 215 C300 275 250 310 195 305 C145 300 118 260 118 215 Z"/></clipPath>
<path d="M122 200 C100 180 75 168 54 168 C66 186 90 202 120 214 Z" fill="{c2}"/>
<path d="M120 210 C90 200 60 192 38 198 C54 212 80 224 118 230 Z" fill="{c2}"/>
<path d="M120 224 C90 230 62 242 48 258 C72 260 100 250 126 240 Z" fill="{c2}"/>
<path d="M190 300 L186 336 M212 300 L216 336 M172 342 L186 336 L198 344 M206 344 L216 336 L230 342" fill="none" stroke-width="7"/>
<path d="M268 96 C262 72 276 60 290 66 C298 58 314 64 312 78 C300 80 292 86 288 94 Z" fill="{c1}"/>
<path d="M118 215 C120 160 170 128 225 130 C230 100 255 85 285 88 C325 92 345 125 338 160 C334 190 310 205 300 215 C300 275 250 310 195 305 C145 300 118 260 118 215 Z" fill="{c0}"/>
<path clip-path="url(#sw-bird)" d="M170 252 C196 226 270 220 310 224 L310 320 L150 320 Z" fill="{c2}"/>
<path d="M118 215 C120 160 170 128 225 130 C230 100 255 85 285 88 C325 92 345 125 338 160 C334 190 310 205 300 215 C300 275 250 310 195 305 C145 300 118 260 118 215 Z" fill="none"/>
<path d="M332 140 L374 152 L334 168 Z" fill="{c3}"/>
<path d="M334 154 L358 154" fill="none" stroke-width="4"/>
<path d="M148 202 C172 150 240 144 272 180 C264 222 230 252 190 256 C178 244 166 240 170 228 C154 226 144 214 148 202 Z" fill="{c1}"/>
<path d="M196 250 C206 226 222 210 250 200 M178 236 C188 214 204 200 232 190 M168 220 C178 200 194 188 214 182" fill="none" stroke-width="5"/>
<circle cx="300" cy="130" r="17" fill="#fff"/><circle cx="304" cy="131" r="9" fill="#111"/>
<circle cx="307" cy="127" r="3" fill="#fff" stroke="none"/>
<ellipse cx="312" cy="172" rx="10" ry="6" fill="{c3}" stroke-width="4"/>
<path d="M352 84 L352 56 L368 52 L368 78 M352 62 L368 58" fill="none" stroke-width="5"/>
<circle cx="347" cy="85" r="6" fill="#111" stroke="none"/><circle cx="363" cy="80" r="6" fill="#111" stroke="none"/>`,
  knight: `
<path d="M150 172 C118 222 112 284 124 326 L276 326 C286 284 280 222 250 172 Z" fill="{c2}"/>
<path d="M160 292 L160 342 L196 342 L196 292 Z M208 292 L208 342 L244 342 L244 292 Z" fill="{c0}"/>
<path d="M152 336 L198 336 L198 370 L168 370 Q152 370 152 354 Z M206 336 L252 336 L252 354 Q252 370 236 370 L206 370 Z" fill="{c3}"/>
<path d="M286 240 L286 64 L294 40 L302 64 L302 240 Z" fill="{c4}"/>
<path d="M294 72 L294 226" fill="none" stroke-width="4"/>
<path d="M145 176 Q200 160 255 176 L265 302 Q200 318 135 302 Z" fill="{c1}"/>
<path d="M138 262 Q200 276 262 262 L263 282 Q200 296 137 282 Z" fill="{c3}"/>
<rect x="190" y="263" width="20" height="22" rx="4" fill="{c4}" stroke-width="5"/>
<path d="M200 192 L216 216 L200 240 L184 216 Z" fill="{c2}" stroke-width="5"/>
<rect x="266" y="234" width="56" height="16" rx="8" fill="{c3}"/>
<path d="M240 180 C270 186 286 220 290 252 L270 260 C266 232 252 212 234 206 Z" fill="{c0}"/>
<rect x="284" y="250" width="20" height="26" rx="6" fill="{c3}"/>
<circle cx="294" cy="284" r="9" fill="{c3}"/>
<circle cx="282" cy="256" r="16" fill="{c0}"/>
<ellipse cx="244" cy="182" rx="24" ry="15" fill="{c0}"/>
<path d="M100 190 L176 190 L176 250 C176 284 142 304 138 308 C134 304 100 284 100 250 Z" fill="{c2}"/>
<path d="M112 201 L164 201 L164 250 C164 274 142 290 138 293 C134 290 112 274 112 250 Z" fill="none" stroke-width="5"/>
<path d="M138 212 L138 282 M118 238 L158 238" fill="none" stroke-width="7"/>
<path d="M200 58 C190 22 230 6 262 22 C246 26 240 34 246 44 C232 40 222 46 220 58 Z" fill="{c2}"/>
<path d="M140 110 C140 48 260 48 260 110 L260 150 C260 166 246 174 230 174 L170 174 C154 174 140 166 140 150 Z" fill="{c0}"/>
<path d="M162 98 L238 98 Q246 98 246 106 L246 144 Q246 162 226 162 L174 162 Q154 162 154 144 L154 106 Q154 98 162 98 Z" fill="#fff"/>
<path d="M200 54 L200 96" fill="none" stroke-width="6"/>
<circle cx="182" cy="126" r="6" fill="#111" stroke="none"/><circle cx="218" cy="126" r="6" fill="#111" stroke="none"/>
<path d="M186 144 Q200 156 214 144" fill="none" stroke-width="6"/>
<circle cx="150" cy="134" r="4" fill="#111" stroke="none"/><circle cx="250" cy="134" r="4" fill="#111" stroke="none"/>`,
  princess: `
<path d="M136 110 C130 40 270 40 264 110 C270 170 292 222 270 252 C250 242 238 202 236 150 L164 150 C162 202 150 242 130 252 C108 222 130 170 136 110 Z" fill="{c3}"/>
<path d="M168 205 C150 260 110 320 84 360 C140 382 260 382 316 360 C290 320 250 260 232 205 Z" fill="{c0}"/>
<path d="M92 350 C124 362 154 360 176 348 C202 362 228 362 254 348 C276 360 296 360 310 352" fill="none" stroke-width="5"/>
<path d="M182 232 C172 280 162 320 150 364 M218 232 C228 280 238 320 250 364 M200 236 L200 370" fill="none" stroke-width="5"/>
<rect x="188" y="144" width="24" height="22" fill="{c4}"/>
<path d="M146 182 C128 210 126 236 140 252 C150 250 156 242 152 230 C148 214 156 200 164 188 Z" fill="{c4}"/>
<path d="M254 182 C272 200 284 216 288 230 L272 240 C264 224 252 210 240 196 Z" fill="{c4}"/>
<path d="M168 160 L232 160 C238 180 238 200 234 216 C212 226 188 226 166 216 C162 200 162 180 168 160 Z" fill="{c1}"/>
<path d="M190 176 L210 190 M210 176 L190 190 M190 194 L210 208 M210 194 L190 208" fill="none" stroke-width="4"/>
<ellipse cx="160" cy="172" rx="22" ry="18" fill="{c1}"/><ellipse cx="240" cy="172" rx="22" ry="18" fill="{c1}"/>
<path d="M282 238 L310 162" fill="none" stroke-width="7"/>
<circle cx="280" cy="238" r="11" fill="{c4}"/>
<path d="M312 126 L319 142 L336 144 L323 155 L327 172 L312 163 L297 172 L301 155 L288 144 L305 142 Z" fill="{c2}" stroke-width="7"/>
<path d="M346 118 L350 108 M356 136 L366 134 M298 116 L292 106" fill="none" stroke-width="5"/>
<circle cx="200" cy="110" r="46" fill="{c4}"/>
<path d="M154 102 C160 70 190 58 220 64 C238 68 252 84 248 104 C230 92 214 84 205 72 C195 88 178 100 154 102 Z" fill="{c3}"/>
<path d="M164 66 L170 28 L186 50 L200 18 L214 50 L230 28 L236 66 Z" fill="{c2}"/>
<circle cx="200" cy="52" r="6" fill="#fff" stroke-width="4"/><circle cx="179" cy="58" r="4" fill="#fff" stroke-width="3"/><circle cx="221" cy="58" r="4" fill="#fff" stroke-width="3"/>
<ellipse cx="184" cy="114" rx="6" ry="8" fill="#111" stroke="none"/><ellipse cx="216" cy="114" rx="6" ry="8" fill="#111" stroke="none"/>
<circle cx="186" cy="111" r="2" fill="#fff" stroke="none"/><circle cx="218" cy="111" r="2" fill="#fff" stroke="none"/>
<path d="M177 106 L172 100 M223 106 L228 100" fill="none" stroke-width="4"/>
<ellipse cx="172" cy="130" rx="8" ry="5" fill="{c0}" stroke-width="3"/><ellipse cx="228" cy="130" rx="8" ry="5" fill="{c0}" stroke-width="3"/>
<path d="M190 134 Q200 144 210 134" fill="none" stroke-width="6"/>`,
  dragon: `
<clipPath id="sw-dragon"><path d="M110 240 C110 190 160 170 215 175 C250 178 270 190 278 205 C285 230 280 270 250 290 C210 310 140 300 120 275 C113 265 110 252 110 240 Z"/></clipPath>
<path d="M198 186 L232 104 L266 84 Q244 112 242 146 Z" fill="{c1}"/>
<path d="M118 252 C72 272 48 242 58 212 C64 192 82 186 92 196 C80 206 80 228 100 230 C110 230 118 226 126 220 Z" fill="{c0}"/>
<path d="M62 202 C38 198 26 178 32 160 C46 168 56 168 66 160 C74 178 74 192 62 202 Z" fill="{c3}"/>
<path d="M150 280 C145 305 150 320 158 330 L188 330 C188 318 178 314 176 300 L180 280 Z M226 284 C222 305 228 320 234 330 L264 330 C264 318 254 314 252 300 L256 282 Z" fill="{c0}"/>
<path d="M168 330 L168 320 M177 330 L177 320 M244 330 L244 320 M253 330 L253 320" fill="none" stroke-width="4"/>
<path d="M140 188 L150 162 L164 180 Z M172 178 L184 152 L196 176 Z M206 176 L220 150 L232 180 Z M262 160 L262 134 L280 148 Z" fill="{c3}"/>
<path d="M110 240 C110 190 160 170 215 175 C250 178 270 190 278 205 C285 230 280 270 250 290 C210 310 140 300 120 275 C113 265 110 252 110 240 Z" fill="{c0}"/>
<g clip-path="url(#sw-dragon)">
<path d="M180 266 C204 250 262 246 292 250 L292 310 L150 310 Z" fill="{c2}"/>
<path d="M190 280 C214 274 244 272 284 276 M196 294 C204 280 240 278 280 282" fill="none" stroke-width="5"/>
</g>
<path d="M110 240 C110 190 160 170 215 175 C250 178 270 190 278 205 C285 230 280 270 250 290 C210 310 140 300 120 275 C113 265 110 252 110 240 Z" fill="none"/>
<path d="M244 202 C254 162 268 142 290 130 L322 170 C300 180 288 202 278 230 Z" fill="{c0}"/>
<path d="M260 214 C270 200 282 190 296 186" fill="none" stroke-width="5"/>
<path d="M218 192 L256 96 L302 58 Q256 72 210 40 Q206 92 140 80 Q182 128 162 196 Z" fill="{c1}"/>
<path d="M256 96 L210 40 M256 96 L140 80 M256 96 L190 150" fill="none" stroke-width="6"/>
<path d="M252 92 L258 74 L266 92 Z" fill="{c3}" stroke-width="6"/>
<path d="M296 98 C288 80 290 62 300 52 C304 70 312 82 318 92 Z M328 90 C328 72 336 58 348 52 C346 70 346 82 342 94 Z" fill="{c3}"/>
<path d="M280 140 C275 105 300 86 330 88 C352 90 362 104 364 118 C378 120 392 132 390 150 C388 168 370 176 350 174 C330 176 300 172 290 160 C284 154 281 148 280 140 Z" fill="{c0}"/>
<circle cx="324" cy="124" r="17" fill="#fff"/><circle cx="328" cy="125" r="9" fill="#111"/>
<circle cx="331" cy="121" r="3" fill="#fff" stroke="none"/>
<path d="M308 102 Q322 94 340 102" fill="none" stroke-width="5"/>
<ellipse cx="378" cy="138" rx="3" ry="4" fill="#111" stroke="none"/>
<path d="M344 160 Q362 170 382 156" fill="none" stroke-width="6"/>
<ellipse cx="346" cy="146" rx="9" ry="5" fill="{c3}" stroke-width="3"/>`,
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
