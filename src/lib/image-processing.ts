// Deterministic, on-device image processing for scanned coloring sheets.
// Pure pixel math on RGBA buffers so it runs in any browser (and in tests).

export interface Px { data: Uint8ClampedArray; width: number; height: number }
export interface Pt { x: number; y: number }

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Solve the 3x3 homography mapping the unit square corners to quad [tl,tr,br,bl]. */
function squareToQuad(q: Pt[]): number[] {
  const [p0, p1, p2, p3] = q as [Pt, Pt, Pt, Pt];
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y;
  const sx = p0.x - p1.x + p2.x - p3.x;
  const sy = p0.y - p1.y + p2.y - p3.y;
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (sx * dy2 - dx2 * sy) / den;
  const h = (dx1 * sy - sx * dy1) / den;
  return [
    p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x, p0.x,
    p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y, p0.y,
    g, h, 1,
  ];
}

/** Perspective-correct the quad (tl,tr,br,bl) of src into an outW x outH image. */
export function warpQuad(src: Px, quad: Pt[], outW: number, outH: number): Px {
  const m = squareToQuad(quad);
  const out = new Uint8ClampedArray(outW * outH * 4);
  const { data, width, height } = src;
  for (let y = 0; y < outH; y++) {
    const v = (y + 0.5) / outH;
    for (let x = 0; x < outW; x++) {
      const u = (x + 0.5) / outW;
      const w = m[6]! * u + m[7]! * v + 1;
      const sx = (m[0]! * u + m[1]! * v + m[2]!) / w - 0.5;
      const sy = (m[3]! * u + m[4]! * v + m[5]!) / w - 0.5;
      const x0 = Math.floor(sx), y0 = Math.floor(sy);
      const fx = sx - x0, fy = sy - y0;
      const o = (y * outW + x) * 4;
      for (let c = 0; c < 4; c++) {
        const s = (xx: number, yy: number) =>
          data[(clamp(yy, 0, height - 1) * width + clamp(xx, 0, width - 1)) * 4 + c]!;
        const top = s(x0, y0) * (1 - fx) + s(x0 + 1, y0) * fx;
        const bot = s(x0, y0 + 1) * (1 - fx) + s(x0 + 1, y0 + 1) * fx;
        out[o + c] = top * (1 - fy) + bot * fy;
      }
    }
  }
  return { data: out, width: outW, height: outH };
}

/** Grow a quad (tl,tr,br,bl) outward by `margin` of its own size, following its perspective. */
export function expandQuad(quad: Pt[], margin: number): Pt[] {
  const m = squareToQuad(quad);
  const at = (u: number, v: number): Pt => {
    const w = m[6]! * u + m[7]! * v + 1;
    return { x: (m[0]! * u + m[1]! * v + m[2]!) / w, y: (m[3]! * u + m[4]! * v + m[5]!) / w };
  };
  return [at(-margin, -margin), at(1 + margin, -margin), at(1 + margin, 1 + margin), at(-margin, 1 + margin)];
}

/**
 * Flatten lighting: estimate the paper colour across the page (coarse blocks,
 * max-filtered so ink doesn't count as paper), then divide it out per channel.
 * This removes shadows and warm/cool casts in one step.
 */
export function normalizeLighting(src: Px): Px {
  const { data, width, height } = src;
  const B = Math.max(8, Math.round(Math.max(width, height) / 40));
  const bw = Math.ceil(width / B), bh = Math.ceil(height / B);
  const blocks = new Float32Array(bw * bh * 3);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      // brightest ~25% of pixels in the block approximate the paper there
      const vals: number[][] = [];
      for (let y = by * B; y < Math.min(height, (by + 1) * B); y += 2) {
        for (let x = bx * B; x < Math.min(width, (bx + 1) * B); x += 2) {
          const i = (y * width + x) * 4;
          vals.push([data[i]!, data[i + 1]!, data[i + 2]!]);
        }
      }
      vals.sort((a, b) => b[0]! + b[1]! + b[2]! - (a[0]! + a[1]! + a[2]!));
      const n = Math.max(1, Math.floor(vals.length / 4));
      const k = (by * bw + bx) * 3;
      for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) blocks[k + c]! += vals[j]![c]! / n;
    }
  }
  // max-filter 2 blocks out, then a box blur, so coloured areas borrow nearby paper
  const maxed = new Float32Array(blocks.length);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    for (let c = 0; c < 3; c++) {
      let mv = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const yy = by + dy, xx = bx + dx;
        if (yy < 0 || xx < 0 || yy >= bh || xx >= bw) continue;
        mv = Math.max(mv, blocks[(yy * bw + xx) * 3 + c]!);
      }
      maxed[(by * bw + bx) * 3 + c] = mv;
    }
  }
  const bg = new Float32Array(blocks.length);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    for (let c = 0; c < 3; c++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = by + dy, xx = bx + dx;
        if (yy < 0 || xx < 0 || yy >= bh || xx >= bw) continue;
        s += maxed[(yy * bw + xx) * 3 + c]!; n++;
      }
      bg[(by * bw + bx) * 3 + c] = Math.max(40, s / n);
    }
  }
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    const gy = clamp(y / B - 0.5, 0, bh - 1);
    const y0 = Math.floor(gy), y1 = Math.min(bh - 1, y0 + 1), fy = gy - y0;
    for (let x = 0; x < width; x++) {
      const gx = clamp(x / B - 0.5, 0, bw - 1);
      const x0 = Math.floor(gx), x1 = Math.min(bw - 1, x0 + 1), fx = gx - x0;
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const p = (yy: number, xx: number) => bg[(yy * bw + xx) * 3 + c]!;
        const paper = (p(y0, x0) * (1 - fx) + p(y0, x1) * fx) * (1 - fy) + (p(y1, x0) * (1 - fx) + p(y1, x1) * fx) * fy;
        out[i + c] = (data[i + c]! / paper) * 255;
      }
      out[i + 3] = data[i + 3]!;
    }
  }
  // auto-levels black point: darkest 1% becomes true black so outlines stay bold
  const hist = new Uint32Array(256);
  for (let i = 0; i < out.length; i += 4) hist[Math.round((out[i]! + out[i + 1]! + out[i + 2]!) / 3)]!++;
  let acc = 0, black = 0;
  const target = (out.length / 4) * 0.01;
  for (let v = 0; v < 256; v++) { acc += hist[v]!; if (acc >= target) { black = v; break; } }
  black = Math.min(black, 120);
  if (black > 0) {
    const k = 255 / (255 - black);
    for (let i = 0; i < out.length; i += 4) for (let c = 0; c < 3; c++) out[i + c] = (out[i + c]! - black) * k;
  }
  return { data: out, width, height };
}

/**
 * Turn bright, low-saturation (paper) pixels transparent with a feathered ramp.
 * cleanup 0..100: higher removes more. Edge pixels are "un-mixed" from white so
 * no pale halo remains around the artwork.
 */
export function removePaper(src: Px, cleanup: number): Px {
  const lo = clamp(0.95 - cleanup * 0.0035, 0.55, 0.95);
  const hi = Math.min(1.001, lo + 0.1);
  const { data, width, height } = src;
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    const whiteness = Math.min(r, g, b) / 255; // high only when bright AND unsaturated
    let a = 1 - smoothstep(lo, hi, whiteness);
    if (a < 0.06) a = 0;
    if (a > 0 && a < 1) {
      // colour = a*ink + (1-a)*white  →  ink = (colour - (1-a)*255) / a
      out[i] = clamp((r - (1 - a) * 255) / a, 0, 255);
      out[i + 1] = clamp((g - (1 - a) * 255) / a, 0, 255);
      out[i + 2] = clamp((b - (1 - a) * 255) / a, 0, 255);
    } else {
      out[i] = r; out[i + 1] = g; out[i + 2] = b;
    }
    out[i + 3] = Math.round(a * (data[i + 3]! / 255) * 255);
  }
  return { data: out, width, height };
}

/**
 * Background-aware paper removal. Only paper connected to the outer edge
 * (flood-filled up to the dark outlines) becomes transparent, so uncoloured
 * white areas INSIDE a closed outline stay solid white. Small leftover specks
 * (dust, smudges, paper grain) are then erased.
 */
export function removeBackground(src: Px, cleanup: number): Px {
  const { width: w, height: h } = src;
  const n = w * h;
  const ramp = removePaper(src, cleanup); // alpha + un-mixed colour for edge pixels
  const d = src.data;
  // outline barrier: dark pixels, thickened by 1px so small pen gaps don't leak
  const dark = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    if ((d[i]! + d[i + 1]! + d[i + 2]!) / 3 < 110) dark[p] = 1;
  }
  const wall = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!dark[y * w + x]) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const yy = y + dy, xx = x + dx;
      if (yy >= 0 && xx >= 0 && yy < h && xx < w) wall[yy * w + xx] = 1;
    }
  }
  // flood from the border through anything that isn't solid ink/colour
  const outside = new Uint8Array(n);
  const stack: number[] = [];
  const passable = (p: number) => !wall[p] && ramp.data[p * 4 + 3]! < 200;
  const seed = (p: number) => { if (!outside[p] && passable(p)) { outside[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    if (x > 0) seed(p - 1);
    if (x < w - 1) seed(p + 1);
    if (p >= w) seed(p - w);
    if (p < n - w) seed(p + w);
  }
  const out = new Uint8ClampedArray(d.length);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    if (outside[p]) {
      out[i] = ramp.data[i]!; out[i + 1] = ramp.data[i + 1]!; out[i + 2] = ramp.data[i + 2]!; out[i + 3] = ramp.data[i + 3]!;
    } else {
      // inside the outline: keep the real colour, fully opaque (white stays white)
      out[i] = d[i]!; out[i + 1] = d[i + 1]!; out[i + 2] = d[i + 2]!; out[i + 3] = d[i + 3]!;
    }
  }
  return despeckle({ data: out, width: w, height: h }, Math.max(12, Math.round(n * 0.0004)));
}

/** Erase visible islands smaller than minArea pixels (8-connected). */
export function despeckle(src: Px, minArea: number): Px {
  const { width: w, height: h } = src;
  const n = w * h;
  const out = new Uint8ClampedArray(src.data);
  const seen = new Uint8Array(n);
  const comp: number[] = [];
  for (let s = 0; s < n; s++) {
    if (seen[s] || out[s * 4 + 3]! <= 25) continue;
    comp.length = 0;
    const stack = [s]; seen[s] = 1;
    while (stack.length) {
      const p = stack.pop()!; comp.push(p);
      const x = p % w, y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue;
        const q = yy * w + xx;
        if (!seen[q] && out[q * 4 + 3]! > 25) { seen[q] = 1; stack.push(q); }
      }
    }
    if (comp.length < minArea) for (const p of comp) out[p * 4 + 3] = 0;
  }
  return { data: out, width: w, height: h };
}

/** Boost saturation (vibrancy 0..100; 0 leaves colours unchanged). */
export function boostColor(src: Px, vibrancy: number): Px {
  const f = 1 + vibrancy / 50;
  const { data } = src;
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    out[i] = l + (r - l) * f;
    out[i + 1] = l + (g - l) * f;
    out[i + 2] = l + (b - l) * f;
    out[i + 3] = data[i + 3]!;
  }
  return { data: out, width: src.width, height: src.height };
}

/** Crop a fraction off each side. */
export function insetCrop(src: Px, frac: number): Px {
  const dx = Math.round(src.width * frac), dy = Math.round(src.height * frac);
  return crop(src, dx, dy, src.width - 2 * dx, src.height - 2 * dy);
}

export function crop(src: Px, x0: number, y0: number, w: number, h: number): Px {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const s = ((y + y0) * src.width + x0) * 4;
    out.set(src.data.subarray(s, s + w * 4), y * w * 4);
  }
  return { data: out, width: w, height: h };
}

/** Trim fully transparent borders, keeping a small padding. Returns null if empty. */
export function trimTransparent(src: Px, pad = 6): Px | null {
  let minX = src.width, minY = src.height, maxX = -1, maxY = -1;
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    if (src.data[(y * src.width + x) * 4 + 3]! > 25) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(src.width - 1, maxX + pad); maxY = Math.min(src.height - 1, maxY + pad);
  return crop(src, minX, minY, maxX - minX + 1, maxY - minY + 1);
}

/** Full clean-up pipeline from a straightened frame image to a transparent cutout. */
export function makeCutout(straight: Px, frameInset: number, cleanup: number, vibrancy: number): Px | null {
  const inner = insetCrop(straight, frameInset);
  return trimTransparent(boostColor(removeBackground(normalizeLighting(inner), cleanup), vibrancy));
}
