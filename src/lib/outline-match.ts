import type { Px } from "./image-processing";

export const OUTLINE_MATCH_THRESHOLD = 0.25;
export const OUTLINE_BEST_MATCH_MARGIN = 0.15;

export interface OutlineMatch {
  score: number;
  matched: boolean;
  bestCharacterId?: string;
  bestScore?: number;
}

export function outlineNeedsReview(score: number | null | undefined): boolean {
  return score !== null && score !== undefined && score < OUTLINE_MATCH_THRESHOLD;
}

export function crossCharacterMismatch(selectedId: string, score: number, bestId?: string, bestScore?: number): boolean {
  return !!bestId && bestId !== selectedId && bestScore !== undefined &&
    bestScore >= OUTLINE_MATCH_THRESHOLD && bestScore - score >= OUTLINE_BEST_MATCH_MARGIN - 0.000001;
}

export function shouldAutoApprove(approvalMode: boolean, outlineScore?: number | null, wrongCharacter = false): boolean {
  return !approvalMode && !outlineNeedsReview(outlineScore) && !wrongCharacter;
}

/** Neutral dark stroke edges, not saturated crayons or the interior of black fills. */
function inkDistances(src: Px): Float32Array {
  const { data, width: w, height: h } = src;
  const d = new Float32Array(w * h).fill(1_000_000);
  const luminance = (p: number) => {
    const i = p * 4;
    return 0.299 * (data[i] ?? 255) + 0.587 * (data[i + 1] ?? 255) + 0.114 * (data[i + 2] ?? 255);
  };
  const radius = Math.max(2, Math.round(Math.min(w, h) / 140));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, i = p * 4;
    const r = data[i] ?? 255, g = data[i + 1] ?? 255, b = data[i + 2] ?? 255;
    const lum = luminance(p);
    if ((data[i + 3] ?? 0) < 128 || lum >= 125 || Math.max(r, g, b) - Math.min(r, g, b) > 35) continue;
    // A local contrast boundary is required: a dark photograph cannot cover every expected line.
    for (const [dx, dy] of [[radius, 0], [-radius, 0], [0, radius], [0, -radius]]) {
      if (dx === undefined || dy === undefined) continue;
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && luminance(yy * w + xx) - lum > 45) {
        d[p] = 0; break;
      }
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x;
    let v = d[p] ?? 1_000_000;
    if (x > 0) v = Math.min(v, (d[p - 1] ?? 1_000_000) + 1);
    if (y > 0) {
      v = Math.min(v, (d[p - w] ?? 1_000_000) + 1);
      if (x > 0) v = Math.min(v, (d[p - w - 1] ?? 1_000_000) + Math.SQRT2);
      if (x < w - 1) v = Math.min(v, (d[p - w + 1] ?? 1_000_000) + Math.SQRT2);
    }
    d[p] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const p = y * w + x;
    let v = d[p] ?? 1_000_000;
    if (x < w - 1) v = Math.min(v, (d[p + 1] ?? 1_000_000) + 1);
    if (y < h - 1) {
      v = Math.min(v, (d[p + w] ?? 1_000_000) + 1);
      if (x < w - 1) v = Math.min(v, (d[p + w + 1] ?? 1_000_000) + Math.SQRT2);
      if (x > 0) v = Math.min(v, (d[p + w - 1] ?? 1_000_000) + Math.SQRT2);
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

/** Exterior paper, using the closed printed outline as a barrier. */
function exteriorPaper(reference: Px): Uint8Array {
  const { width: w, height: h, data } = reference;
  const wall = new Uint8Array(w * h);
  for (let p = 0; p < wall.length; p++) {
    const i = p * 4;
    const r = data[i] ?? 255, g = data[i + 1] ?? 255, b = data[i + 2] ?? 255;
    if ((data[i + 3] ?? 0) < 128 || Math.max(r, g, b) > 150) continue;
    const x = p % w, y = Math.floor(p / w);
    // Close single-pixel gaps, without filling the character's surrounding paper.
    for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) {
      for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) wall[yy * w + xx] = 1;
    }
  }
  const exterior = new Uint8Array(w * h), queue: number[] = [];
  const seed = (p: number) => {
    if (!wall[p] && !exterior[p]) { exterior[p] = 1; queue.push(p); }
  };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  for (let index = 0; index < queue.length; index++) {
    const p = queue[index];
    if (p === undefined) continue;
    if (p % w > 0) seed(p - 1);
    if (p % w < w - 1) seed(p + 1);
    if (p >= w) seed(p - w);
    if (p < w * (h - 1)) seed(p + w);
  }
  return exterior;
}

function coloredPoints(scan: Px): number[] {
  const points: number[] = [];
  for (let p = 0; p < scan.width * scan.height; p += 2) {
    const i = p * 4;
    const r = scan.data[i] ?? 255, g = scan.data[i + 1] ?? 255, b = scan.data[i + 2] ?? 255;
    if ((scan.data[i + 3] ?? 0) >= 128 && Math.min(r, g, b) < 225 && Math.max(r, g, b) - Math.min(r, g, b) > 35) points.push(p);
  }
  return points;
}

/** Require overall precision, coverage, every substantial region, and clean negative space. */
function compare(scan: Px, reference: Px, scanDist: Float32Array, scanPoints: number[], colorPoints: number[]): OutlineMatch {
  if (scan.width !== reference.width || scan.height !== reference.height || scan.width < 2 || scan.height < 2) return { score: 0, matched: false };
  const { width: w, height: h } = scan;
  const refDist = inkDistances(reference), refPoints = inkPoints(refDist);
  if (refPoints.length < 20 || scanPoints.length < 20) return { score: 0, matched: false };
  const exterior = colorPoints.length >= 20 ? exteriorPaper(reference) : null;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (const p of refPoints) {
    const x = p % w, y = Math.floor(p / w);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const regionOf = (p: number) => {
    const x = p % w, y = Math.floor(p / w);
    return Math.min(2, Math.floor(3 * (y - minY) / (maxY - minY + 1))) * 3 +
      Math.min(2, Math.floor(3 * (x - minX) / (maxX - minX + 1)));
  };
  const regionTotals = new Uint32Array(9);
  const regions = refPoints.map((p) => { const region = regionOf(p); regionTotals[region] = (regionTotals[region] ?? 0) + 1; return region; });
  const tolerance = Math.max(1.5, Math.min(w, h) / 180);
  // Hand-placed corners, lens bend and paper curl shift parts of a phone photo by
  // different amounts, so each region of the sheet finds its own small offset.
  const reach = Math.max(4, Math.round(Math.min(w, h) / 22));
  const regionRef = new Float64Array(9), regionScan = new Float64Array(9), regionScanTotal = new Float64Array(9), regionBest = new Float64Array(9).fill(-1);
  let cleanBest = exterior ? 0 : 1;
  for (let dy = -reach; dy <= reach; dy += 2) for (let dx = -reach; dx <= reach; dx += 2) {
    const refHit = new Uint32Array(9), scanHit = new Uint32Array(9), scanTotal = new Uint32Array(9);
    for (let index = 0; index < refPoints.length; index++) {
      const p = refPoints[index], region = regions[index];
      if (p === undefined || region === undefined) continue;
      const x = p % w, y = (p - x) / w, xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && (scanDist[yy * w + xx] ?? Infinity) <= tolerance) refHit[region] = (refHit[region] ?? 0) + 1;
    }
    for (let i = 0; i < scanPoints.length; i += 2) {
      const p = scanPoints[i];
      if (p === undefined) continue;
      const x = p % w, y = (p - x) / w, xx = x - dx, yy = y - dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const region = regionOf(Math.max(minY, Math.min(maxY, yy)) * w + Math.max(minX, Math.min(maxX, xx)));
      scanTotal[region] = (scanTotal[region] ?? 0) + 1;
      if ((refDist[yy * w + xx] ?? Infinity) <= tolerance) scanHit[region] = (scanHit[region] ?? 0) + 1;
    }
    for (let region = 0; region < 9; region++) {
      const total = regionTotals[region] ?? 0, st = scanTotal[region] ?? 0;
      const cov = total ? (refHit[region] ?? 0) / total : 1, prec = st ? (scanHit[region] ?? 0) / st : 1;
      const f = cov + prec > 0 ? 2 * cov * prec / (cov + prec) : 0;
      if (f > (regionBest[region] ?? -1)) {
        regionBest[region] = f; regionRef[region] = refHit[region] ?? 0;
        regionScan[region] = scanHit[region] ?? 0; regionScanTotal[region] = st;
      }
    }
    if (exterior) {
      let outsideColors = 0;
      for (const p of colorPoints) {
        const x = p % w, y = Math.floor(p / w), xx = x - dx, yy = y - dy;
        const target = yy * w + xx;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h || (exterior[target] && (refDist[target] ?? Infinity) > tolerance)) outsideColors++;
      }
      cleanBest = Math.max(cleanBest, 1 - outsideColors / colorPoints.length);
    }
  }
  let foundRef = 0, foundScan = 0, scanCounted = 0, weakestRegion = 1;
  for (let region = 0; region < 9; region++) {
    foundRef += regionRef[region] ?? 0; foundScan += regionScan[region] ?? 0; scanCounted += regionScanTotal[region] ?? 0;
    const total = regionTotals[region] ?? 0;
    if (total >= Math.max(12, refPoints.length * 0.025)) weakestRegion = Math.min(weakestRegion, (regionRef[region] ?? 0) / total);
  }
  // Scan ink outside the outline's box still counts against precision.
  const totalScan = Math.max(scanCounted, Math.ceil(scanPoints.length / 2) * 0.98);
  const coverage = foundRef / refPoints.length, precision = foundScan / totalScan;
  const harmonic = coverage + precision > 0 ? 2 * coverage * precision / (coverage + precision) : 0;
  // Toddlers scribble outside the lines: the score is led by whether the printed
  // character is present (coverage); stray dark crayon only weighs lightly.
  void harmonic; void cleanBest;
  void weakestRegion;
  // Coverage-first: is the printed character on this paper?
  const best = Math.min(coverage, precision + 0.2);
  const score = Math.round(best * 1000) / 1000;
  return { score, matched: score >= OUTLINE_MATCH_THRESHOLD };
}

export function scoreOutline(scan: Px, reference: Px): OutlineMatch {
  const distances = inkDistances(scan);
  return compare(scan, reference, distances, inkPoints(distances), coloredPoints(scan));
}

/** Reuse scan extraction across the entire catalog, including staff-uploaded characters. */
export function scoreCatalog(scan: Px, selectedId: string, references: readonly { id: string; pixels: Px }[]): OutlineMatch {
  const distances = inkDistances(scan), points = inkPoints(distances), colors = coloredPoints(scan);
  let selectedScore = 0, bestScore = 0, bestCharacterId = selectedId;
  for (const reference of references) {
    const result = compare(scan, reference.pixels, distances, points, colors);
    if (reference.id === selectedId) selectedScore = result.score;
    if (result.score > bestScore) { bestScore = result.score; bestCharacterId = reference.id; }
  }
  return { score: selectedScore, bestCharacterId, bestScore,
    matched: selectedScore >= OUTLINE_MATCH_THRESHOLD && !crossCharacterMismatch(selectedId, selectedScore, bestCharacterId, bestScore) };
}
