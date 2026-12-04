import { artBody, type CharacterDef } from "./registry";
import QRCode from "qrcode";

// Printed sheet geometry (SVG units; 100 units = 1 inch on an 8.5x11 page).
export const SHEET = { width: 850, height: 1100 };
// Outer corners of the four L-shaped brackets. The scanner straightens this box.
export const FRAME = { x: 75, y: 170, w: 700, h: 850 };
/** Fraction of the straightened frame trimmed on each side to drop the brackets. */
export const FRAME_INSET = 0.075;

function bracket(x: number, y: number, dx: number, dy: number) {
  const L = 70;
  return `<path d="M${x + dx * L} ${y} L${x} ${y} L${x} ${y + dy * L}" fill="none" stroke="#000" stroke-width="16" stroke-linecap="square"/>`;
}

function frameContents(def: CharacterDef, colors?: readonly string[]): string {
  const { x, y, w, h } = FRAME;
  const art = 560;
  const ax = x + (w - art) / 2;
  const ay = y + (h - art) / 2;
  return `${bracket(x, y, 1, 1)}${bracket(x + w, y, -1, 1)}${bracket(x, y + h, 1, -1)}${bracket(x + w, y + h, -1, -1)}
<rect x="${x + 50}" y="${y + 50}" width="${w - 100}" height="${h - 100}" rx="24" fill="none" stroke="#c8c8c8" stroke-width="3" stroke-dasharray="14 12"/>
<g transform="translate(${ax} ${ay}) scale(${art / 400})">${artBody(def, colors)}</g>`;
}

/** The exact printed frame, used as the on-device outline-match reference. */
export function frameSvg(def: CharacterDef): string {
  const { x, y, w, h } = FRAME;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>${frameContents(def)}</svg>`;
}

/** Vector modules keep the printed QR crisp, including in downloaded PNG sheets. */
function sheetQr(url: string): string {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const quiet = 4;
  const size = modules.size + quiet * 2;
  const paths: string[] = [];
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (modules.get(y, x)) paths.push(`M${x + quiet} ${y + quiet}h1v1h-1z`);
    }
  }
  return `<svg x="695" y="8" width="130" height="130" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="#fff"/><path d="${paths.join("")}" fill="#000"/></svg>
<text x="760" y="152" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="15" fill="#111">Scan your drawing</text>`;
}

export function sheetSvg(def: CharacterDef, colors?: readonly string[], scanUrl?: string): string {
  const titleX = scanUrl ? 340 : 425;
  const titleSize = Math.min(44, (scanUrl ? 560 : 680) / Math.max(1, def.label.length * 0.7));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SHEET.width} ${SHEET.height}" width="100%" height="100%">
<rect width="${SHEET.width}" height="${SHEET.height}" fill="#fff"/>
<text x="${titleX}" y="80" text-anchor="middle" font-family="Fredoka, Nunito, Arial, sans-serif" font-size="${titleSize}" font-weight="700" fill="#111">${escapeXml(def.label)}</text>
<text x="${titleX}" y="125" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="22" fill="#444">Color me in, then join StoryWorld Live!</text>
${scanUrl ? sheetQr(scanUrl) : ""}
${frameContents(def, colors)}
<text x="425" y="1070" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="18" fill="#666">Keep the four black corners in the photo.</text>
</svg>`;
}

function escapeXml(v: string) {
  return v.replace(/[<>&"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}
