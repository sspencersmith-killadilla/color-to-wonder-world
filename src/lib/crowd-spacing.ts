export interface CrowdBody {
  id: string; x: number; y: number; w: number; h: number; vx: number; vy: number;
}

/** Elliptical, predictive personal space. Cruise velocities and animation poses stay untouched. */
export function separationForce(a: CrowdBody, b: CrowdBody, walking: boolean) {
  const rx = (a.w + b.w) * 0.75;
  const ry = (a.h + b.h) * 0.65;
  const dx = b.x - a.x, dy = walking ? 0 : b.y - a.y;
  const distance = Math.hypot(dx / rx, dy / ry);
  const predicted = Math.hypot((dx + (b.vx - a.vx) * 0.6) / rx,
    walking ? 0 : (dy + (b.vy - a.vy) * 0.6) / ry);
  const proximity = Math.max(0, 1 - Math.min(distance, predicted));
  const strength = Math.min(80, rx * 2 * proximity * proximity);
  // Coincident centers still separate deterministically, including a shared drawn path.
  const direction = dx === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dx);
  const length = Math.hypot(dx, dy);
  return { x: length < 0.01 ? direction * strength : dx / length * strength,
    y: walking || length < 0.01 ? 0 : dy / length * strength };
}

/** Prefer open space over an arrival inside an existing cluster. */
export function leastCrowdedPosition(candidates: { x: number; y: number }[], neighbors: CrowdBody[], size: { w: number; h: number }, walking: boolean) {
  let best = candidates[0] ?? { x: 0, y: 0 }, bestScore = -Infinity;
  for (const candidate of candidates) {
    const score = Math.min(...neighbors.map((n) => Math.hypot(
      (n.x - candidate.x) / ((n.w + size.w) * 0.75),
      walking ? 0 : (n.y - candidate.y) / ((n.h + size.h) * 0.65))), 1000);
    if (score > bestScore) { best = candidate; bestScore = score; }
  }
  return best;
}