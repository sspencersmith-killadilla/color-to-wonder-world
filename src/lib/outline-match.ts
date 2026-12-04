import type { Px } from "./image-processing";

// Below this score, a real photographed sheet waits for a grown-up even when
// approval mode is off. Demo submissions have no score and keep their old path.
export const OUTLINE_MATCH_THRESHOLD = 0.7;

export interface OutlineMatch {
  score: number;
  matched: boolean;
}

export function outlineNeedsReview(score: number | null | undefined): boolean {
  return score !== null && score !== undefined && score < OUTLINE_MATCH_THRESHOLD;
}

export function shouldAutoApprove(approvalMode: boolean, outlineScore?: number | null): boolean {
  return !approvalMode && !outlineNeedsReview(outlineScore);
}

/** Approximate distance in pixels from every pixel to the nearest dark pixel. */
function inkDistances(src: Px): Float32Array {
  const { data, width: w, height: h } = src;
  const n = w * h;
  const far = 1_000_000;
  const d = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const lum = 0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!;
    d[p] = lum < 150 ? 0 : far;
  }
  // Two-pass chamfer transform: fast, deterministic, and tolerant of antialiasing.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x;
    let v = d[p]!;
    if (x > 0) v = Math.min(v, d[p - 1]! + 1);
    if (y > 0) {
      v = Math.min(v, d[p - w]! + 1);
      if (x > 0) v = Math.min(v, d[p - w - 1]! + Math.SQRT2);
      if (x < w - 1) v = Math.min(v, d[p - w + 1]! + Math.SQRT2);
    }
    d[p] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const p = y * w + x;
    let v = d[p]!;
    if (x < w - 1) v = Math.min(v, d[p + 1]! + 1);
    if (y < h - 1) {
      v = Math.min(v, d[p + w]! + 1);
      if (x < w - 1) v = Math.min(v, d[p + w + 1]! + Math.SQRT2);
      if (x > 0) v = Math.min(v, d[p + w - 1]! + Math.SQRT2);
    }
    d[p] = v;
  }
  return d;
}

function inkPoints(dist: Float32Array): number[] {
  const points: number[] = [];
  for (let p = 0; p < dist.length; p++) if (dist[p] === 0) points.push(p);
  return points;
}

/**
 * Score dark-line overlap between a straightened, cropped photo and the exact
 * printed outline. Most weight goes to finding the expected lines; a smaller
 * precision term rejects unrelated dark photos without punishing dark coloring.
 * Small translations are searched to tolerate imperfect corner placement.
 */
export function scoreOutline(scan: Px, reference: Px): OutlineMatch {
  if (scan.width !== reference.width || scan.height !== reference.height || scan.width < 2 || scan.height < 2) {
    return { score: 0, matched: false };
  }
  const { width: w, height: h } = scan;
  const scanDist = inkDistances(scan);
  const refDist = inkDistances(reference);
  const refPoints = inkPoints(refDist);
  const scanPoints = inkPoints(scanDist);
  if (refPoints.length < 20 || scanPoints.length < 20) return { score: 0, matched: false };

  const tolerance = Math.max(3, Math.round(Math.min(w, h) / 110));
  const reach = Math.max(4, Math.round(Math.min(w, h) / 80));
  let best = 0;
  for (let dy = -reach; dy <= reach; dy += 2) {
    for (let dx = -reach; dx <= reach; dx += 2) {
      let foundRef = 0;
      for (const p of refPoints) {
        const x = p % w, y = (p - x) / w;
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && scanDist[yy * w + xx]! <= tolerance) foundRef++;
      }
      let foundScan = 0;
      // Sampling every other scanned ink pixel keeps dense dark coloring cheap.
      for (let i = 0; i < scanPoints.length; i += 2) {
        const p = scanPoints[i]!;
        const x = p % w, y = (p - x) / w;
        const xx = x - dx, yy = y - dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && refDist[yy * w + xx]! <= tolerance) foundScan++;
      }
      const coverage = foundRef / refPoints.length;
      const precision = foundScan / Math.ceil(scanPoints.length / 2);
      best = Math.max(best, coverage * 0.85 + precision * 0.15);
    }
  }
  const score = Math.round(best * 1000) / 1000;
  return { score, matched: score >= OUTLINE_MATCH_THRESHOLD };
}
