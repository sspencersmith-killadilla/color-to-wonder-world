// StoryWorld Live canvas engine: procedural parallax panorama + animated characters.
// Pure browser code; created inside useEffect only.
import type { CharacterDef } from "@/lib/characters/registry";
import { getTheme, type ThemeDef } from "@/lib/themes";
import { chime } from "./sound";
import { leastCrowdedPosition, separationForce } from "@/lib/crowd-spacing";
import { actorBounds, characterArea, type WorldAreas } from "@/lib/world-areas";

type Img = HTMLImageElement | HTMLCanvasElement;
type Mode = "walk" | "pose" | "hop" | "wave" | "spin" | "cheer" | "fly" | "low" | "orbit";

interface Actor {
  id: string; def: CharacterDef; img: Img | null; name: string | null; isSample: boolean; born: number;
  x: number; y: number; vx: number; vy: number; baseY: number; targetY: number;
  avoidX: number; avoidY: number; lane: number;
  h: number; w: number; dir: 1 | -1; phase: number; angle: number;
  mode: Mode; modeT: number; nextMode: number;
  tapSpin: number; showName: number; arrive: number; pop: number;
  leaving: boolean; alpha: number; cooldown: number; meetCd: number; puffT: number;
  orbit: { p: Actor; r: number; a: number; spin: number; done: number } | null;
}
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: "bubble" | "spark" | "heart" | "gold" | "burst"; size: number; color: string }
interface Star { x: number; y: number; r: number; tw: number }
interface Cloud { x: number; y: number; s: number; speed: number; layer: number }

const MAX_PATRONS = 35;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]!;

export class WorldEngine {
  private ctx: CanvasRenderingContext2D;
  private W = 0; private H = 0; private dpr = 1;
  private actors: Actor[] = [];
  private particles: Particle[] = [];
  private stars: Star[] = [];
  private clouds: Cloud[] = [];
  private bg: HTMLCanvasElement | null = null;
  private towers: { x: number; y: number; h: number }[] = [];
  private raf = 0; private last = 0; private t = 0;
  soundOn = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    this.resize();
  }

  // ---------- layout ----------
  private get Z() {
    const H = this.H;
    return {
      spaceTop: H * 0.03, spaceBot: H * 0.22, skyTop: H * 0.27, skyBot: H * 0.47,
      horizon: H * 0.6, groundTop: H * 0.665, groundBot: H * 0.72, oceanTop: H * 0.76, oceanBot: H * 0.96,
    };
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.W = Math.max(320, r.width); this.H = Math.max(240, r.height);
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
    for (const a of this.actors) this.sizeActor(a);
    this.buildScene();
  }

  // ---------- theme ----------
  private theme: ThemeDef = getTheme(null);
  private kelp: { x: number; h: number; w: number; color: string; ph: number }[] = [];
  private flies: { x: number; y: number; ph: number; sp: number }[] = [];

  setTheme(id: string) {
    const next = getTheme(id);
    if (next.id === this.theme.id) return;
    this.theme = next;
    this.buildScene();
  }

  /** Staff-uploaded background picture painted over the scenery (null = painted scenery only). */
  private backdrop: HTMLImageElement | null = null;
  setBackdrop(img: HTMLImageElement | null) {
    if (img === this.backdrop) return;
    this.backdrop = img;
    this.buildScene();
  }

  private areas: WorldAreas | null = null;
  setAreas(areas: WorldAreas | null) {
    if (JSON.stringify(areas) === JSON.stringify(this.areas)) return;
    this.areas = areas;
    this.actors = this.actors.filter((a) => {
      const zone = characterArea(a.def, areas);
      if (!zone) { this.release(a); return false; }
      if (areas) {
        this.sizeActor(a);
        const bounds = this.roamingBounds(a);
        a.y = a.baseY = a.targetY = rand(bounds.top, bounds.bottom);
        a.orbit = null;
      } else {
        this.sizeActor(a);
        const Z = this.Z;
        const range = zone === "ocean" ? [Z.oceanTop + a.h * 0.7, Z.oceanBot - a.h * 0.6]
          : zone === "space" ? [Z.spaceTop + a.h * 0.6, Z.spaceBot]
          : zone === "sky" ? [Z.skyTop + a.h * 0.5, Z.skyBot - a.h * 0.3]
          : [Z.groundTop, Z.groundBot];
        a.y = a.baseY = a.targetY = rand(range[0] ?? 0, range[1] ?? this.H);
        a.orbit = null;
      }
      return true;
    });
    this.particles = [];
    this.buildScene();
  }

  // ---------- painted backdrop (rebuilt on resize / theme change) ----------
  private buildScene() {
    const { W, H } = this; const Z = this.Z; const T = this.theme; const C = T.c;
    this.stars = Array.from({ length: Math.round(W / 7) }, () => ({ x: rand(-40, W + 40), y: rand(0, T.id === "outer-space" ? Z.horizon * 0.9 : Z.skyTop), r: rand(0.5, 2.2), tw: rand(0, 6.28) }));
    this.clouds = Array.from({ length: 9 }, (_, i) => ({ x: rand(0, W), y: rand(Z.skyTop - H * 0.02, Z.skyBot), s: rand(0.6, 1.3) * H * 0.05, speed: rand(6, 16), layer: i % 2 }));
    this.kelp = Array.from({ length: Math.round(W / 60) }, () => ({ x: rand(0, W), h: rand(H * 0.05, H * 0.11), w: rand(4, 9), color: pick(C.kelp), ph: rand(0, 6.28) }));
    this.flies = T.sparkles ? Array.from({ length: 28 }, () => ({ x: rand(0, W), y: rand(Z.skyBot, Z.oceanTop), ph: rand(0, 6.28), sp: rand(0.3, 0.9) })) : [];
    const cx = W * 0.5;
    this.towers = T.landmark === "castle" ? [
      { x: cx - H * 0.2, y: Z.horizon, h: H * 0.2 }, { x: cx + H * 0.2, y: Z.horizon, h: H * 0.2 },
      { x: cx - H * 0.08, y: Z.horizon, h: H * 0.27 }, { x: cx + H * 0.08, y: Z.horizon, h: H * 0.27 },
    ] : [];
    const pad = 60;
    const c = document.createElement("canvas");
    c.width = Math.round((W + pad * 2) * this.dpr); c.height = Math.round(H * this.dpr);
    const g = c.getContext("2d")!;
    g.scale(this.dpr, this.dpr); g.translate(pad, 0);
    const L = -pad, R = W + pad;
    // seeded randomness so the painting stays put between rebuilds of the same size
    let seed = 7;
    const srand = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };

    // sky: deep space → daylight
    const sky = g.createLinearGradient(0, 0, 0, Z.horizon);
    sky.addColorStop(0, C.space); sky.addColorStop(0.28, C.space2);
    sky.addColorStop(0.45, C.skyTop); sky.addColorStop(1, C.sky);
    g.fillStyle = sky; g.fillRect(L, 0, R - L, Z.horizon + 2);
    // nebulae
    g.save(); g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      const nx = srand(0, W), ny = srand(Z.spaceTop, Z.spaceBot), nr = srand(H * 0.08, H * 0.18);
      const ng = g.createRadialGradient(nx, ny, 0, nx, ny, nr);
      ng.addColorStop(0, hexA(C.nebula[i % C.nebula.length]!, 0.28)); ng.addColorStop(1, hexA(C.nebula[i % C.nebula.length]!, 0));
      g.fillStyle = ng; g.beginPath(); g.ellipse(nx, ny, nr * 1.6, nr, srand(-0.5, 0.5), 0, 6.28); g.fill();
    }
    g.restore();
    // moon with craters
    const mx = W * 0.12, my = Z.spaceTop + H * 0.06, mr = H * 0.04;
    const mg = g.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
    mg.addColorStop(0, "#fffbe8"); mg.addColorStop(1, "#d9d2b8");
    g.fillStyle = "rgba(255,250,220,0.18)"; g.beginPath(); g.arc(mx, my, mr * 1.8, 0, 6.28); g.fill();
    g.fillStyle = mg; g.beginPath(); g.arc(mx, my, mr, 0, 6.28); g.fill();
    g.fillStyle = "rgba(160,150,120,0.35)";
    for (const [dx, dy, r] of [[-0.3, -0.2, 0.22], [0.35, 0.1, 0.16], [-0.05, 0.4, 0.12]] as const) { g.beginPath(); g.arc(mx + dx * mr, my + dy * mr, r * mr, 0, 6.28); g.fill(); }
    // sun glow
    const sx = W * 0.85, sy = Z.skyTop + H * 0.05;
    const sun = g.createRadialGradient(sx, sy, 0, sx, sy, H * 0.16);
    sun.addColorStop(0, `rgba(${C.sun},0.95)`); sun.addColorStop(0.25, `rgba(${C.sun},0.55)`); sun.addColorStop(1, `rgba(${C.sun},0)`);
    g.fillStyle = sun; g.fillRect(L, 0, R - L, Z.horizon);
    // distant mountains (two layers, hazier further back)
    for (const [k, alpha, hgt] of [[0, 0.55, 0.16], [1, 0.85, 0.11]] as const) {
      const base = Z.horizon - H * 0.03;
      const peaks: [number, number][] = [];
      for (let x = L; x <= R + 80; x += srand(70, 140)) peaks.push([x, base - srand(0.4, 1) * H * hgt]);
      g.globalAlpha = alpha; g.fillStyle = k ? mix(C.mountain, C.hillFar, 0.25) : C.mountain;
      g.beginPath(); g.moveTo(L, base + 4);
      for (let i = 0; i < peaks.length; i++) {
        const [px, py] = peaks[i]!; const nx = peaks[i + 1]?.[0] ?? R;
        g.lineTo(px, py); g.lineTo((px + nx) / 2, base - srand(0.05, 0.25) * H * hgt);
      }
      g.lineTo(R, base + 4); g.closePath(); g.fill();
      if (!k) { // snow caps
        g.fillStyle = C.snow; g.globalAlpha = 0.75;
        for (const [px, py] of peaks) if (base - py > H * hgt * 0.7) {
          const s = (base - py) * 0.22;
          g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * 0.8, py + s); g.lineTo(px + s * 0.2, py + s * 0.8); g.lineTo(px - s * 0.3, py + s * 1.05); g.lineTo(px - s * 0.8, py + s); g.closePath(); g.fill();
        }
      }
      g.globalAlpha = 1;
    }
    // rolling far hills with little round trees
    g.fillStyle = C.hillFar;
    g.beginPath(); g.moveTo(L, Z.horizon + 4);
    for (let x = L; x <= R; x += 20) g.lineTo(x, Z.horizon - H * 0.035 - Math.sin(x / 140) * H * 0.02 - Math.sin(x / 57) * H * 0.006);
    g.lineTo(R, Z.horizon + 4); g.closePath(); g.fill();
    for (let i = 0; i < W / 26; i++) {
      const tx = srand(L, R); if (Math.abs(tx - cx) < H * 0.3) continue;
      const ty = Z.horizon - H * 0.03 - Math.sin(tx / 140) * H * 0.02, tr = srand(H * 0.008, H * 0.016);
      g.fillStyle = mix(C.tree, "#000000", 0.25); g.fillRect(tx - tr * 0.15, ty - tr * 0.2, tr * 0.3, tr * 1.2);
      g.fillStyle = C.tree; g.beginPath(); g.arc(tx, ty - tr * 0.8, tr, 0, 6.28); g.fill();
      g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.arc(tx - tr * 0.35, ty - tr * 1.1, tr * 0.4, 0, 6.28); g.fill();
    }
    // landmark
    if (T.landmark === "castle") this.drawCastle(g, cx, Z.horizon);
    else if (T.landmark === "lighthouse") this.drawLighthouse(g, cx, Z.horizon);
    else if (T.landmark === "moonbase") this.drawMoonbase(g, cx, Z.horizon);
    else this.drawTown(g, cx, Z.horizon);
    // grounds
    const grass = g.createLinearGradient(0, Z.horizon, 0, Z.oceanTop);
    grass.addColorStop(0, C.grass); grass.addColorStop(1, C.grass2);
    g.fillStyle = grass; g.beginPath(); g.moveTo(L, Z.horizon);
    for (let x = L; x <= R; x += 24) g.lineTo(x, Z.horizon - Math.sin(x / 210 + 1) * H * 0.012);
    g.lineTo(R, Z.oceanTop + 10); g.lineTo(L, Z.oceanTop + 10); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2; g.beginPath();
    for (let x = L; x <= R; x += 24) g.lineTo(x, Z.horizon + 1 - Math.sin(x / 210 + 1) * H * 0.012);
    g.stroke();
    if (T.id === "outer-space") { // craters
      for (let i = 0; i < W / 90; i++) {
        const kx = srand(L, R), ky = srand(Z.horizon + H * 0.02, Z.oceanTop - H * 0.01), kr = srand(H * 0.008, H * 0.02);
        g.fillStyle = "rgba(0,0,0,0.12)"; g.beginPath(); g.ellipse(kx, ky, kr * 2, kr * 0.6, 0, 0, 6.28); g.fill();
        g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, ky + 1, kr * 2, kr * 0.6, 0, 0.2, 2.9); g.stroke();
      }
    }
    if (T.landmark === "castle") {
      g.fillStyle = C.sea; g.fillRect(cx - H * 0.26, Z.horizon + H * 0.008, H * 0.52, H * 0.018);
      g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(cx - H * 0.26, Z.horizon + H * 0.008, H * 0.52, H * 0.004);
      g.fillStyle = "#9a6b3f"; g.fillRect(cx - H * 0.035, Z.horizon - H * 0.002, H * 0.07, H * 0.035);
      g.strokeStyle = "#6e4a2a"; g.lineWidth = 2;
      for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(cx - H * 0.035, Z.horizon + i * H * 0.007); g.lineTo(cx + H * 0.035, Z.horizon + i * H * 0.007); g.stroke(); }
    }
    // winding path
    g.fillStyle = C.path;
    g.beginPath(); g.ellipse(cx, Z.groundBot - H * 0.01, W * 0.48, H * 0.022, 0, 0, Math.PI * 2); g.fill();
    // grass tufts + flowers
    for (let i = 0; i < W / 14; i++) {
      const fx = srand(L, R), fy = srand(Z.horizon + H * 0.02, Z.oceanTop - 6);
      if (T.id !== "outer-space" && i % 2) {
        g.strokeStyle = mix(C.grass2, "#000000", 0.15); g.lineWidth = 1.5; g.beginPath();
        g.moveTo(fx - 3, fy); g.lineTo(fx - 4, fy - 6); g.moveTo(fx, fy); g.lineTo(fx, fy - 8); g.moveTo(fx + 3, fy); g.lineTo(fx + 5, fy - 6); g.stroke();
      } else {
        const fr = srand(1.6, 3.6);
        g.fillStyle = pick(C.flowers);
        for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(fx + Math.cos(p * 1.256) * fr, fy + Math.sin(p * 1.256) * fr, fr * 0.75, 0, 6.28); g.fill(); }
        g.fillStyle = "#ffe066"; g.beginPath(); g.arc(fx, fy, fr * 0.55, 0, 6.28); g.fill();
      }
    }
    // shoreline
    g.fillStyle = mix(C.sand, "#ffffff", 0.2);
    g.beginPath(); g.moveTo(L, Z.oceanTop + 2);
    for (let x = L; x <= R; x += 20) g.lineTo(x, Z.oceanTop - H * 0.008 - Math.sin(x / 70) * H * 0.004);
    g.lineTo(R, Z.oceanTop + 4); g.closePath(); g.fill();
    // ocean
    const sea = g.createLinearGradient(0, Z.oceanTop, 0, H);
    sea.addColorStop(0, C.sea); sea.addColorStop(1, C.seaDeep);
    g.fillStyle = sea; g.fillRect(L, Z.oceanTop, R - L, H - Z.oceanTop);
    // distant reef silhouettes
    g.fillStyle = hexA(C.seaDeep, 0.35);
    g.beginPath(); g.moveTo(L, H);
    for (let x = L; x <= R; x += 30) g.lineTo(x, H - H * 0.07 - Math.abs(Math.sin(x / 110)) * H * 0.04);
    g.lineTo(R, H); g.fill();
    // sandy floor with ripples
    g.fillStyle = C.sand; g.beginPath(); g.moveTo(L, H);
    for (let x = L; x <= R; x += 24) g.lineTo(x, H - H * 0.03 - Math.sin(x / 90) * H * 0.008);
    g.lineTo(R, H); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.08)"; g.lineWidth = 2;
    for (let i = 0; i < W / 40; i++) { const rx = srand(L, R), ry = srand(H - H * 0.022, H - 4); g.beginPath(); g.arc(rx, ry + 8, 10, 3.6, 5.8); g.stroke(); }
    // coral, rocks and shells
    for (let i = 0; i < W / 80; i++) this.drawCoral(g, srand(L, R), H - H * 0.02, srand(H * 0.03, H * 0.06), pick(C.coral), srand);
    for (let i = 0; i < W / 120; i++) {
      const rx = srand(L, R), rr = srand(H * 0.01, H * 0.02);
      g.fillStyle = mix(C.seaDeep, "#888888", 0.4); g.beginPath(); g.ellipse(rx, H - H * 0.02, rr * 1.4, rr, 0, Math.PI, 0); g.fill();
      g.fillStyle = pick(["#ffd6a5", "#ffadad", "#fdffb6"]); g.beginPath(); g.arc(rx + rr * 2, H - H * 0.016, rr * 0.35, Math.PI, 0); g.fill();
    }
    if (this.backdrop && this.backdrop.naturalWidth > 0) {
      const b = this.backdrop; const bw = W;
      const k = Math.max(bw / b.naturalWidth, H / b.naturalHeight);
      const dw = b.naturalWidth * k, dh = b.naturalHeight * k;
      g.drawImage(b, (bw - dw) / 2, (H - dh) / 2, dw, dh);
      // Extend edges without changing the cover crop used by staff's preview.
      g.drawImage(b, 0, 0, 1, b.naturalHeight, L, 0, pad, H);
      g.drawImage(b, b.naturalWidth - 1, 0, 1, b.naturalHeight, W, 0, pad, H);
    }
    // soft vignette for a framed, storybook look
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(10,10,40,0.28)");
    g.fillStyle = vg; g.fillRect(L, 0, R - L, H);
    if (this.backdrop) this.towers = [];
    if (this.areas) {
      const { space, sky, kingdom } = this.areas;
      this.stars = space ? this.stars.map((s) => ({ ...s, y: rand(space.top * H, space.bottom * H) })) : [];
      this.clouds = sky ? this.clouds.map((s) => ({ ...s, y: rand((sky.top + 0.03) * H, (sky.bottom - 0.03) * H) })) : [];
      // Uploaded artwork supplies its own plants and landmarks.
      this.kelp = [];
      this.flies = kingdom ? this.flies.map((f) => ({ ...f, y: rand(kingdom.top * H, kingdom.bottom * H) })) : [];
    }
    this.bg = c;
  }

  private drawCoral(g: CanvasRenderingContext2D, x: number, y: number, h: number, color: string, r: (a: number, b: number) => number) {
    g.strokeStyle = color; g.lineCap = "round";
    const branch = (bx: number, by: number, len: number, ang: number, w: number, depth: number) => {
      const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
      g.lineWidth = w; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
      if (depth > 0) { branch(ex, ey, len * 0.7, ang - r(0.3, 0.6), w * 0.7, depth - 1); branch(ex, ey, len * 0.7, ang + r(0.3, 0.6), w * 0.7, depth - 1); }
      else { g.fillStyle = mix(color, "#ffffff", 0.35); g.beginPath(); g.arc(ex, ey, w * 0.8, 0, 6.28); g.fill(); }
    };
    branch(x, y, h * 0.45, -Math.PI / 2 + r(-0.2, 0.2), Math.max(3, h * 0.14), 2);
  }

  private drawCastle(g: CanvasRenderingContext2D, cx: number, base: number) {
    const H = this.H; const C = this.theme.c;
    const stone = C.stone, shade = C.stoneShade, roof = C.roof;
    g.lineWidth = 3; g.strokeStyle = C.trim; g.lineJoin = "round";
    // back wall with brick texture
    g.fillStyle = stone; g.fillRect(cx - H * 0.2, base - H * 0.1, H * 0.4, H * 0.1); g.strokeRect(cx - H * 0.2, base - H * 0.1, H * 0.4, H * 0.1);
    g.strokeStyle = hexA(C.trim, 0.25); g.lineWidth = 1;
    for (let row = 1; row < 5; row++) {
      const yy = base - H * 0.1 + row * H * 0.02; g.beginPath(); g.moveTo(cx - H * 0.2, yy); g.lineTo(cx + H * 0.2, yy); g.stroke();
      for (let x = cx - H * 0.2 + (row % 2) * H * 0.015; x < cx + H * 0.2; x += H * 0.03) { g.beginPath(); g.moveTo(x, yy - H * 0.02); g.lineTo(x, yy); g.stroke(); }
    }
    g.strokeStyle = C.trim; g.lineWidth = 3;
    g.fillStyle = stone;
    for (let x = cx - H * 0.2; x < cx + H * 0.2; x += H * 0.025) { g.fillRect(x, base - H * 0.115, H * 0.014, H * 0.016); g.strokeRect(x, base - H * 0.115, H * 0.014, H * 0.016); }
    for (const t of this.towers) {
      const tw = t.h > H * 0.22 ? H * 0.06 : H * 0.05;
      const tg = g.createLinearGradient(t.x - tw / 2, 0, t.x + tw / 2, 0);
      tg.addColorStop(0, stone); tg.addColorStop(0.6, stone); tg.addColorStop(1, shade);
      g.fillStyle = tg; g.fillRect(t.x - tw / 2, t.y - t.h, tw, t.h); g.strokeRect(t.x - tw / 2, t.y - t.h, tw, t.h);
      // roof with shading
      const rg = g.createLinearGradient(t.x - tw * 0.65, 0, t.x + tw * 0.65, 0);
      rg.addColorStop(0, mix(roof, "#ffffff", 0.2)); rg.addColorStop(1, mix(roof, "#000000", 0.2));
      g.fillStyle = rg; g.beginPath(); g.moveTo(t.x - tw * 0.7, t.y - t.h); g.lineTo(t.x, t.y - t.h - tw * 1.4); g.lineTo(t.x + tw * 0.7, t.y - t.h); g.closePath(); g.fill(); g.stroke();
      // glowing windows
      for (const wy of [0.62, 0.35]) {
        g.fillStyle = "#3b4a6b"; g.beginPath(); g.arc(t.x, t.y - t.h * wy, tw * 0.17, Math.PI, 0); g.lineTo(t.x + tw * 0.17, t.y - t.h * wy + tw * 0.25); g.lineTo(t.x - tw * 0.17, t.y - t.h * wy + tw * 0.25); g.closePath(); g.fill();
        g.fillStyle = "rgba(255,214,120,0.85)"; g.fillRect(t.x - tw * 0.1, t.y - t.h * wy, tw * 0.2, tw * 0.2);
      }
    }
    // gate
    g.fillStyle = "#5a3d24"; g.beginPath(); g.moveTo(cx - H * 0.035, base); g.lineTo(cx - H * 0.035, base - H * 0.05); g.arc(cx, base - H * 0.05, H * 0.035, Math.PI, 0); g.lineTo(cx + H * 0.035, base); g.fill(); g.stroke();
    g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * H * 0.012, base); g.lineTo(cx + i * H * 0.012, base - H * 0.07); g.stroke(); }
  }

  private drawLighthouse(g: CanvasRenderingContext2D, cx: number, base: number) {
    const H = this.H; const C = this.theme.c;
    const x = cx + H * 0.18, h = H * 0.3, bw = H * 0.07, tw = H * 0.045;
    // rocky outcrop
    g.fillStyle = mix(C.hillFar, "#7a6a55", 0.5);
    g.beginPath(); g.ellipse(x, base, H * 0.12, H * 0.03, 0, Math.PI, 0); g.fill();
    // striped tower
    g.save(); g.beginPath(); g.moveTo(x - bw / 2, base); g.lineTo(x - tw / 2, base - h); g.lineTo(x + tw / 2, base - h); g.lineTo(x + bw / 2, base); g.closePath(); g.clip();
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? C.roof : C.stone; g.fillRect(x - bw, base - (h * (i + 1)) / 6, bw * 2, h / 6 + 1); }
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x + bw * 0.1, base - h, bw, h);
    g.restore();
    g.strokeStyle = C.trim; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x - bw / 2, base); g.lineTo(x - tw / 2, base - h); g.lineTo(x + tw / 2, base - h); g.lineTo(x + bw / 2, base); g.stroke();
    // lamp room
    g.fillStyle = "#fff3b0"; g.fillRect(x - tw * 0.45, base - h - tw * 0.8, tw * 0.9, tw * 0.8); g.strokeRect(x - tw * 0.45, base - h - tw * 0.8, tw * 0.9, tw * 0.8);
    g.fillStyle = C.roof; g.beginPath(); g.moveTo(x - tw * 0.7, base - h - tw * 0.8); g.lineTo(x, base - h - tw * 1.6); g.lineTo(x + tw * 0.7, base - h - tw * 0.8); g.closePath(); g.fill(); g.stroke();
    const lg = g.createRadialGradient(x, base - h - tw * 0.4, 0, x, base - h - tw * 0.4, H * 0.08);
    lg.addColorStop(0, "rgba(255,240,160,0.7)"); lg.addColorStop(1, "rgba(255,240,160,0)");
    g.fillStyle = lg; g.beginPath(); g.arc(x, base - h - tw * 0.4, H * 0.08, 0, 6.28); g.fill();
    // beach huts
    for (let i = 0; i < 3; i++) {
      const hx = cx - H * 0.22 + i * H * 0.08, hh = H * 0.05;
      g.fillStyle = [C.coral[0] ?? C.roof, "#4dd2ff", C.flag][i]!; g.fillRect(hx, base - hh, H * 0.05, hh); g.strokeRect(hx, base - hh, H * 0.05, hh);
      g.fillStyle = C.stone; g.beginPath(); g.moveTo(hx - H * 0.006, base - hh); g.lineTo(hx + H * 0.025, base - hh - H * 0.025); g.lineTo(hx + H * 0.056, base - hh); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#5a3d24"; g.fillRect(hx + H * 0.017, base - hh * 0.55, H * 0.016, hh * 0.55);
    }
  }

  private drawMoonbase(g: CanvasRenderingContext2D, cx: number, base: number) {
    const H = this.H; const C = this.theme.c;
    g.strokeStyle = C.trim; g.lineWidth = 3;
    const dome = (x: number, r: number) => {
      const dg = g.createRadialGradient(x - r * 0.4, base - r * 0.6, r * 0.1, x, base, r);
      dg.addColorStop(0, "#ffffff"); dg.addColorStop(1, C.stoneShade);
      g.fillStyle = dg; g.beginPath(); g.arc(x, base, r, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = hexA(C.roof, 0.85);
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(x + i * r * 0.4, base - r * 0.45, r * 0.11, 0, 6.28); g.fill(); }
    };
    // connecting tube
    g.fillStyle = C.stone; g.fillRect(cx - H * 0.2, base - H * 0.025, H * 0.4, H * 0.025); g.strokeRect(cx - H * 0.2, base - H * 0.025, H * 0.4, H * 0.025);
    dome(cx - H * 0.2, H * 0.06); dome(cx, H * 0.1); dome(cx + H * 0.2, H * 0.07);
    // antenna + dish
    g.beginPath(); g.moveTo(cx, base - H * 0.1); g.lineTo(cx, base - H * 0.17); g.stroke();
    g.fillStyle = C.flag; g.beginPath(); g.arc(cx, base - H * 0.17, H * 0.008, 0, 6.28); g.fill();
    g.fillStyle = C.stone; g.beginPath(); g.ellipse(cx + H * 0.27, base - H * 0.08, H * 0.03, H * 0.012, -0.6, 0, 6.28); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx + H * 0.27, base - H * 0.08); g.lineTo(cx + H * 0.27, base); g.stroke();
  }

  private drawTown(g: CanvasRenderingContext2D, cx: number, base: number) {
    const H = this.H; const C = this.theme.c;
    const walls = ["#ffd6a5", "#caffbf", "#9bf6ff", "#ffc6ff", "#fdffb6", "#ffadad"];
    const roofs = [C.roof, "#4d7cff", "#2e9e5b", "#ff9f1c", "#8e5cff"];
    g.strokeStyle = C.trim; g.lineWidth = 3; g.lineJoin = "round";
    let x = cx - H * 0.34; let i = 0;
    while (x < cx + H * 0.34) {
      const w = H * (0.06 + ((i * 37) % 5) * 0.008), h = H * (0.06 + ((i * 53) % 4) * 0.018);
      if (i === 3) { // clock tower
        const tw = H * 0.05, th = H * 0.2;
        g.fillStyle = C.stone; g.fillRect(x, base - th, tw, th); g.strokeRect(x, base - th, tw, th);
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + tw / 2, base - th + tw * 0.6, tw * 0.3, 0, 6.28); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(x + tw / 2, base - th + tw * 0.6); g.lineTo(x + tw / 2, base - th + tw * 0.4); g.moveTo(x + tw / 2, base - th + tw * 0.6); g.lineTo(x + tw * 0.65, base - th + tw * 0.6); g.stroke();
        g.fillStyle = C.roof; g.beginPath(); g.moveTo(x - 4, base - th); g.lineTo(x + tw / 2, base - th - tw); g.lineTo(x + tw + 4, base - th); g.closePath(); g.fill(); g.stroke();
        x += tw + H * 0.01; i++; continue;
      }
      g.fillStyle = walls[i % walls.length]!; g.fillRect(x, base - h, w, h); g.strokeRect(x, base - h, w, h);
      g.fillStyle = roofs[i % roofs.length]!; g.beginPath(); g.moveTo(x - 5, base - h); g.lineTo(x + w / 2, base - h - w * 0.55); g.lineTo(x + w + 5, base - h); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#5a3d24"; g.fillRect(x + w * 0.38, base - h * 0.4, w * 0.24, h * 0.4);
      g.fillStyle = "rgba(255,230,150,0.9)";
      for (let wy = base - h + h * 0.15; wy < base - h * 0.5; wy += h * 0.3) { g.fillRect(x + w * 0.12, wy, w * 0.2, w * 0.2); g.fillRect(x + w * 0.68, wy, w * 0.2, w * 0.2); }
      x += w + H * 0.012; i++;
    }
  }

  // ---------- actors ----------
  private sizeActor(a: Actor) {
    a.h = a.def.size * this.H;
    const iw = a.img ? (a.img as HTMLImageElement).naturalWidth || a.img.width : 1;
    const ih = a.img ? (a.img as HTMLImageElement).naturalHeight || a.img.height : 1;
    a.w = Math.min(a.h * 1.8, a.h * (iw / Math.max(1, ih)));
    if (a.w / a.h > 1.4) a.h = a.w / 1.4;
    const zone = characterArea(a.def, this.areas);
    const band = zone ? this.areas?.[zone] : null;
    if (band) {
      const scale = Math.min(1, (band.bottom - band.top) * this.H * 0.8 / a.h);
      a.h *= scale; a.w *= scale;
    }
  }

  has(id: string) { return this.actors.some((a) => a.id === id && !a.leaving); }
  patronIds() { return this.actors.filter((a) => !a.isSample && !a.leaving).map((a) => a.id); }

  add(opts: { id: string; def: CharacterDef; name: string | null; img: Img; isSample: boolean; arrive: boolean }) {
    const def = opts.def;
    if (this.has(opts.id) || !characterArea(def, this.areas)) return;
    const Z = this.Z; const { W } = this;
    const a: Actor = {
      id: opts.id, def, img: opts.img, name: opts.name, isSample: opts.isSample, born: performance.now(),
      x: rand(W * 0.1, W * 0.9), y: 0, vx: 0, vy: 0, baseY: 0, targetY: 0, h: 0, w: 0, dir: Math.random() < 0.5 ? 1 : -1,
      avoidX: 0, avoidY: 0, lane: (this.actors.filter((p) => characterArea(p.def, this.areas) === "kingdom" && !p.leaving).length % 3 - 1) * 8,
      phase: rand(0, 6.28), angle: 0, mode: "walk", modeT: 0, nextMode: rand(4, 9), tapSpin: 0, showName: 0,
      arrive: opts.arrive ? 10 : 0, pop: opts.arrive ? 0 : 1, leaving: false, alpha: 1, cooldown: rand(3, 10), meetCd: rand(2, 6), puffT: rand(4, 9), orbit: null,
    };
    this.sizeActor(a);
    const m = def.motion;
    if (m === "swim") { a.baseY = rand(Z.oceanTop + a.h * 0.7, Z.oceanBot - a.h * 0.6); a.vx = a.dir * rand(40, 70); }
    else if (m === "rocket") { a.baseY = rand(Z.spaceTop + a.h, Z.spaceBot); a.vx = a.dir * rand(70, 100); a.vy = rand(-25, 25); }
    else if (m === "planet") { a.baseY = rand(Z.spaceTop + a.h * 0.6, Z.spaceBot); a.vx = a.dir * rand(6, 12); }
    else if (m === "bird") { a.baseY = rand(Z.skyTop + a.h * 0.5, Z.skyBot - a.h * 0.3); a.vx = a.dir * rand(60, 90); }
    else if (m === "dragon") { a.baseY = rand(Z.skyTop + a.h * 0.4, Z.skyBot - a.h * 0.2); a.vx = a.dir * rand(45, 65); a.mode = "fly"; }
    else { a.baseY = rand(Z.groundTop, Z.groundBot); a.vx = a.dir * rand(28, 42); }
    const zone = characterArea(def, this.areas);
    if (this.areas && zone) {
      const bounds = actorBounds(this.areas, zone, this.H, a.h, a.x / this.W);
      a.baseY = rand(bounds.top, bounds.bottom);
    }
    a.vx *= rand(0.85, 1.15);
    const walking = zone === "kingdom";
    const neighbors = this.actors.filter((p) => !p.leaving && characterArea(p.def, this.areas) === zone)
      .map((p) => ({ ...p, y: p.baseY }));
    const candidates = Array.from({ length: 24 }, (_, i) => {
      const x = a.w / 2 + (W - a.w) * ((i + 0.5) / 24);
      const bounds = this.roamingBounds(a, x);
      return { x, y: bounds.top + (bounds.bottom - bounds.top) * ((i % 5) / 4) };
    });
    const position = leastCrowdedPosition(candidates, neighbors, a, walking);
    a.x = position.x; a.baseY = position.y;
    a.targetY = a.baseY; a.y = a.baseY;
    this.actors.push(a);
    this.actors.sort((p, q) => this.layer(p) - this.layer(q) || p.baseY - q.baseY);
    if (opts.arrive) {
      this.burst(a.x, a.y, 40);
      if (this.soundOn) chime("arrive");
    }
    // crowd cap: oldest patrons drift away
    const patrons = this.actors.filter((x) => !x.isSample && !x.leaving);
    if (patrons.length > MAX_PATRONS) patrons.slice(0, patrons.length - MAX_PATRONS).forEach((p) => this.remove(p.id));
  }

  private layer(a: Actor) {
    const zone = characterArea(a.def, this.areas);
    return zone === "space" ? 0 : zone === "sky" ? 1 : zone === "kingdom" ? 2 : 3;
  }

  private isWalker(a: Actor) {
    return a.def.motion === "knight" || a.def.motion === "princess";
  }

  private roamingBounds(a: Actor, x = a.x) {
    const zone = characterArea(a.def, this.areas);
    if (this.areas && zone) {
      const bounds = actorBounds(this.areas, zone, this.H, a.h, x / this.W);
      if (zone !== "kingdom") return bounds;
      const band = this.areas.kingdom;
      if (!this.isWalker(a)) {
        // Hover near the ground path, without changing the chosen flying/swimming pose.
        const min = (band?.top ?? 0) * this.H + a.h / 2;
        const max = Math.max(min, (band?.bottom ?? 1) * this.H - a.h / 2);
        const center = Math.max(min, Math.min(max, bounds.top - a.h * 0.35));
        return { top: Math.max(min, center - a.h * 0.2), bottom: Math.min(max, center + a.h * 0.2) };
      }
      const feet = bounds.top + a.h / 2;
      const laneFeet = Math.max(Math.max(a.h, (band?.top ?? 0) * this.H),
        Math.min(Math.min(this.H, (band?.bottom ?? 1) * this.H), feet + a.lane));
      const center = Math.max(a.h / 2, laneFeet - a.h / 2);
      return { top: center, bottom: center };
    }
    const Z = this.Z;
    if (zone === "kingdom") return this.isWalker(a)
      ? { top: Z.groundTop, bottom: Math.max(Z.groundTop, Math.min(Z.groundBot, Z.oceanTop - a.h / 2)) }
      : { top: Z.horizon + a.h / 2, bottom: Math.max(Z.horizon + a.h / 2, Z.oceanTop - a.h / 2) };
    if (zone === "ocean") return { top: Z.oceanTop + a.h * 0.7, bottom: Z.oceanBot - a.h * 0.6 };
    if (zone === "space") return { top: Z.spaceTop + a.h * 0.6, bottom: Math.min(Z.spaceBot, this.H * 0.25 - a.h / 2) };
    return { top: Z.skyTop + a.h * 0.5, bottom: Z.skyBot - a.h * 0.2 };
  }

  remove(id: string) {
    for (const a of this.actors) if (a.id === id && !a.leaving) {
      a.leaving = true; a.orbit = null;
      a.vx = (a.x < this.W / 2 ? -1 : 1) * Math.max(160, Math.abs(a.vx) * 3);
      a.dir = a.vx > 0 ? 1 : -1;
    }
  }

  setName(id: string, name: string | null) { for (const a of this.actors) if (a.id === id) a.name = name; }

  tap(clientX: number, clientY: number) {
    const r = this.canvas.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    for (let i = this.actors.length - 1; i >= 0; i--) {
      const a = this.actors[i]!;
      if (Math.abs(a.x - x) < a.w / 2 && Math.abs(a.y - y) < a.h / 2) {
        a.showName = 3;
        if (Math.random() < 0.5) a.tapSpin = 1; else this.hearts(a.x, a.y - a.h * 0.4);
        if (this.soundOn) chime("tap");
        return;
      }
    }
  }

  // ---------- particles ----------
  private emit(p: Omit<Particle, "max">) { if (this.particles.length < 700) this.particles.push({ ...p, max: p.life }); }
  private burst(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const ang = rand(0, 6.28), sp = rand(80, 260);
      this.emit({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: rand(0.8, 1.6), kind: "burst", size: rand(3, 7), color: pick(["#ffd23f", "#ff6b6b", "#2bc4c4", "#ffffff", "#ff9ff3"]) });
    }
  }
  private hearts(x: number, y: number) {
    for (let i = 0; i < 6; i++) this.emit({ x: x + rand(-20, 20), y, vx: rand(-25, 25), vy: rand(-90, -50), life: rand(1.2, 2), kind: "heart", size: rand(14, 22), color: "#ff4f7a" });
  }
  private gold(x: number, y: number, dir: number) {
    for (let i = 0; i < 26; i++) this.emit({ x, y, vx: dir * rand(60, 200), vy: rand(-60, 60), life: rand(0.8, 1.6), kind: "gold", size: rand(2, 5), color: pick(["#ffd23f", "#ffe98a", "#fff6c9"]) });
  }

  // ---------- loop ----------
  start() { this.last = performance.now(); const loop = (now: number) => { this.frame(now); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); for (const a of this.actors) this.release(a); this.actors = []; }

  private release(a: Actor) { if (a.img instanceof HTMLImageElement) a.img.src = ""; a.img = null; }

  private frame(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    this.update(dt);
    this.draw();
  }

  private update(dt: number) {
    const { W, t } = this; const Z = this.Z;
    const ground = this.actors.filter((a) => characterArea(a.def, this.areas) === "kingdom" && this.isWalker(a) && !a.leaving);
    for (const a of this.actors) {
      a.pop = Math.min(1, a.pop + dt * 1.8);
      a.arrive = Math.max(0, a.arrive - dt); a.showName = Math.max(0, a.showName - dt);
      a.tapSpin = Math.max(0, a.tapSpin - dt * 1.2);
      a.cooldown -= dt; a.meetCd -= dt; a.modeT -= dt;
      if (a.leaving) {
        a.x += a.vx * dt; a.alpha = Math.max(0, a.alpha - dt * 0.25);
        continue;
      }
      const m = a.def.motion;
      const zone = characterArea(a.def, this.areas);
      const bounds = this.roamingBounds(a);
      const roam = () => bounds ? rand(bounds.top, bounds.bottom) : rand(Z.oceanTop + a.h * 0.7, Z.oceanBot - a.h * 0.6);
      if (m === "swim") {
        a.x += a.vx * dt;
        if ((a.x > W - a.w * 0.5 && a.vx > 0) || (a.x < a.w * 0.5 && a.vx < 0)) a.vx = -a.vx;
        if (Math.random() < dt * 0.15) a.targetY = roam();
        a.baseY += (a.targetY - a.baseY) * dt * 0.3;
        a.y = a.baseY + Math.sin(t * 1.3 + a.phase) * a.h * 0.08;
        if (Math.random() < dt * 1.2) this.emit({ x: a.x + a.dir * a.w * 0.45, y: a.y - a.h * 0.1, vx: rand(-5, 5), vy: rand(-45, -30), life: rand(2, 3.5), kind: "bubble", size: rand(2.5, 6), color: "rgba(255,255,255,0.8)" });
      } else if (m === "rocket") {
        if (a.orbit) {
          const o = a.orbit; const sp = 110 / o.r;
          o.a += sp * o.spin * dt; o.done += sp * dt;
          a.x = o.p.x + Math.cos(o.a) * o.r; a.y = o.p.y + Math.sin(o.a) * o.r * 0.75;
          a.angle = o.a + (o.spin * Math.PI) / 2;
          if (o.done > Math.PI * 2 || o.p.leaving) {
            a.vx = Math.cos(a.angle) * 90; a.vy = Math.sin(a.angle) * 40; a.orbit = null; a.cooldown = rand(14, 22);
          }
        } else {
          a.x += a.vx * dt; a.y += a.vy * dt;
          if ((a.y < (bounds?.top ?? Z.spaceTop + a.h * 0.4) && a.vy < 0) || (a.y > (bounds?.bottom ?? Z.spaceBot) && a.vy > 0)) a.vy = -a.vy;
          if (a.x > W + a.w) { a.x = -a.w; a.y = bounds ? rand(bounds.top, bounds.bottom) : rand(Z.spaceTop + a.h, Z.spaceBot); }
          if (a.x < -a.w) { a.x = W + a.w; a.y = bounds ? rand(bounds.top, bounds.bottom) : rand(Z.spaceTop + a.h, Z.spaceBot); }
          a.angle = Math.atan2(a.vy, a.vx);
          if (a.cooldown <= 0) {
            const p = this.actors.find((q) => q.def.motion === "planet" && characterArea(q.def, this.areas) === zone && !q.leaving && Math.hypot(q.x - a.x, q.y - a.y) < q.h * 1.3);
            if (p) {
              const r = Math.max(p.h * 0.85, Math.hypot(p.x - a.x, p.y - a.y));
              if (p.y - r * 0.75 >= bounds.top && p.y + r * 0.75 <= bounds.bottom)
                a.orbit = { p, r, a: Math.atan2(a.y - p.y, a.x - p.x), spin: Math.random() < 0.5 ? 1 : -1, done: 0 };
            }
          }
        }
        a.dir = 1;
        if (Math.random() < dt * 14) {
          const bx = a.x - Math.cos(a.angle) * a.w * 0.5, by = a.y - Math.sin(a.angle) * a.w * 0.5;
          this.emit({ x: bx, y: by, vx: rand(-15, 15), vy: rand(-15, 15), life: rand(0.6, 1.2), kind: "spark", size: rand(1.5, 3.5), color: pick(["#fff6c9", "#ffd23f", "#9cf6ff"]) });
        }
      } else if (m === "planet") {
        a.x += a.vx * dt;
        if ((a.x > W - a.w * 0.6 && a.vx > 0) || (a.x < a.w * 0.6 && a.vx < 0)) a.vx = -a.vx;
        a.y = a.baseY + Math.sin(t * 0.5 + a.phase) * a.h * 0.06;
        a.angle = Math.sin(t * 0.25 + a.phase) * 0.18;
      } else if (m === "bird") {
        a.x += a.vx * dt;
        if (a.x > W + a.w) a.x = -a.w; if (a.x < -a.w) a.x = W + a.w;
        a.y = a.baseY + Math.sin(t * 0.8 + a.phase) * a.h * 0.45;
        a.angle = Math.cos(t * 0.8 + a.phase) * 0.12 * a.dir;
      } else if (m === "dragon") {
        a.x += a.vx * dt;
        if ((a.x > W - a.w * 0.5 && a.vx > 0) || (a.x < a.w * 0.5 && a.vx < 0)) a.vx = -a.vx;
        if (a.mode === "fly" && a.modeT <= 0 && Math.random() < dt * 0.06) { a.mode = "low"; a.modeT = 5; a.targetY = bounds.bottom; }
        if (a.mode === "low" && a.modeT <= 0) { a.mode = "fly"; a.modeT = rand(8, 14); a.targetY = bounds ? rand(bounds.top, bounds.bottom) : rand(Z.skyTop + a.h * 0.4, Z.skyBot - a.h * 0.2); }
        a.baseY += (a.targetY - a.baseY) * dt * 0.8;
        a.y = a.baseY + Math.sin(t * 1.1 + a.phase) * a.h * 0.2;
        a.puffT -= dt;
        if (a.puffT <= 0) { a.puffT = rand(6, 11); this.gold(a.x + a.dir * a.w * 0.48, a.y - a.h * 0.15, a.dir); if (this.soundOn) chime("sparkle"); }
        if (a.mode === "low") for (const g of ground) if (Math.abs(g.x - a.x) < W * 0.2 && (g.mode === "walk") && g.meetCd <= 0) { g.mode = "cheer"; g.modeT = 2; g.meetCd = 8; }
      } else {
        // knight / princess on the castle grounds
        if (a.mode === "walk") {
          a.x += a.vx * dt;
          if ((a.x > W - a.w && a.vx > 0) || (a.x < a.w && a.vx < 0)) a.vx = -a.vx;
          a.dir = a.vx > 0 ? 1 : -1;
          a.nextMode -= dt;
          if (a.nextMode <= 0) {
            a.nextMode = rand(5, 10);
            a.mode = m === "knight" ? (Math.random() < 0.55 ? "pose" : "hop") : Math.random() < 0.6 ? "spin" : "hop";
            a.modeT = a.mode === "hop" ? 0.7 : 1.4;
          }
          if (m === "princess" && Math.random() < dt * 6) this.emit({ x: a.x - a.dir * a.w * 0.3, y: a.y + a.h * 0.3, vx: rand(-10, 10), vy: rand(-30, -10), life: rand(0.6, 1.1), kind: "spark", size: rand(1.5, 3), color: pick(["#ffd23f", "#ff9ff3", "#ffffff"]) });
          // Knight meets Princess: pause and wave
          if (a.meetCd <= 0) {
            const other = ground.find((o) => o !== a && o.def.motion !== m && o.mode === "walk" && o.meetCd <= 0 && Math.abs(o.x - a.x) < (a.w + o.w) * 0.55);
            if (other) for (const p of [a, other]) { p.mode = "wave"; p.modeT = 2.4; p.meetCd = 14; p.dir = p === a ? (other.x > a.x ? 1 : -1) : (a.x > other.x ? 1 : -1); }
          }
        } else if (a.modeT <= 0) {
          a.mode = "walk";
        }
        if (a.mode === "pose" && a.modeT > 1.3 && Math.random() < 0.5) this.emit({ x: a.x + a.dir * a.w * 0.35, y: a.y - a.h * 0.5, vx: rand(-30, 30), vy: rand(-50, -10), life: 0.8, kind: "spark", size: 3, color: "#fff6c9" });
        const walkBounce = a.mode === "walk" ? Math.abs(Math.sin(t * 7 + a.phase)) * a.h * 0.05 : 0;
        const hop = a.mode === "hop" || a.mode === "cheer" ? Math.sin(Math.min(1, (a.mode === "hop" ? 0.7 - a.modeT : (2 - a.modeT) * 2 % 1) / 0.7) * Math.PI) * a.h * 0.3 : 0;
        a.y = a.baseY - walkBounce - Math.max(0, hop);
      }
    }
    // Predictive personal space, smoothed independently of swimming/flapping/walking poses.
    const forces = new Map<Actor, { x: number; y: number }>();
    for (const a of this.actors) forces.set(a, { x: 0, y: 0 });
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]; if (!a || a.leaving || a.orbit) continue;
      const zone = characterArea(a.def, this.areas);
      for (let j = i + 1; j < this.actors.length; j++) {
        const b = this.actors[j]; if (!b || b.leaving || b.orbit || characterArea(b.def, this.areas) !== zone) continue;
        const walking = zone === "kingdom";
        const force = separationForce({ ...a, y: a.def.motion === "rocket" ? a.y : a.baseY },
          { ...b, y: b.def.motion === "rocket" ? b.y : b.baseY }, walking);
        const fa = forces.get(a), fb = forces.get(b);
        if (fa && fb) { fa.x -= force.x; fa.y -= force.y; fb.x += force.x; fb.y += force.y; }
        // Walkers greet and turn away rather than repeatedly marching through one another.
        const dx = b.x - a.x;
        if (walking && dx * (b.vx - a.vx) < 0 && Math.abs(dx) < (a.w + b.w) * 0.72
          && a.meetCd <= 0 && b.meetCd <= 0 && a.mode === "walk" && b.mode === "walk") {
          const direction = dx === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dx);
          a.vx = -direction * Math.abs(a.vx); b.vx = direction * Math.abs(b.vx);
          for (const p of [a, b]) { p.mode = "wave"; p.modeT = 1.2; p.meetCd = 6; }
        }
      }
    }
    for (const a of this.actors) {
      if (a.leaving) continue;
      const force = forces.get(a);
      const ease = 1 - Math.exp(-dt * 5);
      a.avoidX += (Math.max(-80, Math.min(80, force?.x ?? 0)) - a.avoidX) * ease;
      a.avoidY += (Math.max(-60, Math.min(60, force?.y ?? 0)) - a.avoidY) * ease;
      a.x += a.avoidX * dt;
      const shiftY = a.avoidY * dt;
      a.baseY += shiftY; a.targetY += shiftY; a.y += shiftY;
      if (a.def.motion !== "rocket" && a.def.motion !== "bird") {
        a.x = Math.max(a.w / 2, Math.min(W - a.w / 2, a.x));
      }
      const zone = characterArea(a.def, this.areas);
      const b = this.roamingBounds(a);
      const clamp = (v: number) => Math.max(b.top, Math.min(b.bottom, v));
      if (zone === "kingdom" && this.areas && this.isWalker(a)) {
        const bounce = a.baseY - a.y;
        a.baseY = a.targetY = b.top;
        a.y = Math.max(a.h / 2, b.top - bounce);
      } else {
        if (a.def.motion === "rocket" && (a.y < b.top || a.y > b.bottom)) a.vy = a.y < b.top ? Math.abs(a.vy) : -Math.abs(a.vy);
        const offset = a.y - a.baseY;
        a.baseY = clamp(a.baseY); a.targetY = clamp(a.targetY);
        // Reapply the pose offset after constraining its anchor, including on built-in worlds.
        a.y = clamp(a.def.motion === "rocket" ? a.y : a.baseY + offset);
      }
      if (a.def.motion !== "rocket" && a.mode !== "wave") a.dir = a.vx >= 0 ? 1 : -1;
    }
    // Depth order follows current walking lanes, not only the order characters arrived.
    this.actors.sort((p, q) => this.layer(p) - this.layer(q) || p.baseY - q.baseY);
    // remove actors that have left the screen
    this.actors = this.actors.filter((a) => {
      const gone = a.leaving && (a.alpha <= 0 || a.x < -a.w * 2 || a.x > this.W + a.w * 2);
      if (gone) this.release(a);
      return !gone;
    });
    // particles
    for (const p of this.particles) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === "burst" || p.kind === "gold") { p.vx *= 0.96; p.vy = p.vy * 0.96 + 40 * dt; }
      if (p.kind === "bubble") { p.x += Math.sin(this.t * 3 + p.y * 0.05) * 0.3; if (p.y < (this.areas?.ocean?.top ?? 0.76) * this.H) p.life = 0; }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const c of this.clouds) { c.x += c.speed * (c.layer ? 1.6 : 1) * dt; if (c.x - c.s * 3 > W) c.x = -c.s * 3; }
  }

  // ---------- drawing ----------
  private draw() {
    const { ctx, W, H, t } = this; const Z = { ...this.Z, oceanTop: (this.areas?.ocean?.top ?? 0.76) * this.H };
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // burn-in protection: the whole scene drifts a few pixels over many minutes
    const driftX = Math.sin(t / 420) * 10, driftY = Math.cos(t / 530) * 6;
    const camX = Math.sin(t / 90) * 24;
    ctx.translate(driftX, driftY);
    if (this.bg) ctx.drawImage(this.bg, -60 + camX * 0.3, 0, this.bg.width / this.dpr, this.bg.height / this.dpr);
    // stars
    for (const s of this.stars) {
      const a = 0.45 + 0.55 * Math.sin(t * 2 + s.tw);
      ctx.globalAlpha = Math.max(0.1, a); ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(s.x + camX * 0.15, s.y, s.r, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // clouds (two parallax layers)
    for (const c of this.clouds) {
      const C = this.theme.c;
      ctx.fillStyle = `rgba(${C.cloud},${C.cloudAlpha * (c.layer ? 1 : 0.72)})`;
      const x = c.x + camX * (c.layer ? 0.7 : 0.45);
      ctx.beginPath();
      ctx.arc(x, c.y, c.s, 0, 6.28); ctx.arc(x + c.s * 1.1, c.y - c.s * 0.35, c.s * 0.95, 0, 6.28);
      ctx.arc(x + c.s * 2.1, c.y, c.s * 0.85, 0, 6.28); ctx.fill();
    }
    // flags
    for (const tw of this.towers) {
      const fx = tw.x + camX * 0.3, fy = tw.y - tw.h - H * 0.075;
      ctx.strokeStyle = "#6b5640"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy + H * 0.012); ctx.lineTo(fx, fy - H * 0.02); ctx.stroke();
      ctx.fillStyle = this.theme.c.flag; ctx.beginPath(); ctx.moveTo(fx, fy - H * 0.02);
      const L = H * 0.03;
      for (let i = 0; i <= 6; i++) ctx.lineTo(fx + (L * i) / 6, fy - H * 0.02 + Math.sin(t * 6 - i * 0.9 + tw.x) * 2 + (i * H * 0.006) / 6);
      for (let i = 6; i >= 0; i--) ctx.lineTo(fx + (L * i) / 6, fy - H * 0.004 + Math.sin(t * 6 - i * 0.9 + tw.x) * 2 - (i * H * 0.006) / 6);
      ctx.fill();
    }
    // sunbeams in the ocean
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < ((!this.areas || this.areas.ocean) ? 5 : 0); i++) {
      const bx = W * (0.12 + i * 0.2) + Math.sin(t * 0.3 + i) * 30;
      const gr = ctx.createLinearGradient(0, Z.oceanTop, 0, H);
      gr.addColorStop(0, "rgba(255,255,220,0.16)"); gr.addColorStop(1, "rgba(255,255,220,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx - 25, Z.oceanTop); ctx.lineTo(bx + 25, Z.oceanTop); ctx.lineTo(bx + 120, H); ctx.lineTo(bx + 20, H); ctx.fill();
    }
    ctx.restore();
    // swaying kelp
    ctx.lineCap = "round";
    for (const k of this.kelp) {
      const sway = Math.sin(t * 0.9 + k.ph) * k.h * 0.18;
      ctx.strokeStyle = k.color; ctx.lineWidth = k.w; ctx.beginPath();
      ctx.moveTo(k.x, H - H * 0.02); ctx.quadraticCurveTo(k.x + sway * 0.4, H - k.h * 0.55, k.x + sway, H - k.h); ctx.stroke();
    }
    // fireflies / magic sparkles
    for (const f of this.flies) {
      const fx = f.x + Math.sin(t * f.sp + f.ph) * 30, fy = f.y + Math.cos(t * f.sp * 1.3 + f.ph) * 14;
      const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + f.ph * 3));
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 9);
      fg.addColorStop(0, `rgba(255,250,200,${a})`); fg.addColorStop(1, "rgba(255,250,200,0)");
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, 6.28); ctx.fill();
    }
    // wave line
    if (!this.areas || this.areas.ocean) {
      ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 16) ctx.lineTo(x, Z.oceanTop + Math.sin(x / 40 + t * 1.5) * 3);
      ctx.stroke();
    }

    // spotlights behind arriving characters
    for (const a of this.actors) if (a.arrive > 6) {
      const k = Math.min(1, (a.arrive - 6) / 1.5);
      const gr = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.h * 1.3);
      gr.addColorStop(0, `rgba(255,245,190,${0.75 * k})`); gr.addColorStop(1, "rgba(255,245,190,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(a.x, a.y, a.h * 1.3, 0, 6.28); ctx.fill();
    }
    for (const a of this.actors) this.drawActor(a);
    this.drawParticles();
    for (const a of this.actors) this.drawLabels(a);
  }

  private drawActor(a: Actor) {
    if (!a.img) return;
    const { ctx, t } = this; const m = a.def.motion;
    const pop = a.pop < 1 ? 1 - Math.pow(1 - a.pop, 3) * (1 - Math.sin(a.pop * 9) * 0.2) : 1;
    let sx = pop, sy = pop, shear = 0, rot = a.angle;
    if (m === "bird") { const f = Math.sin(t * 14 + a.phase); sy *= 1 + f * 0.12; sx *= 1 - f * 0.05; shear = f * 0.12; }
    if (m === "dragon") { const f = Math.sin(t * 7 + a.phase); sy *= 1 + f * 0.1; shear = f * 0.1; rot = Math.cos(t * 1.1 + a.phase) * 0.08 * a.dir; }
    if (m === "knight" || m === "princess") {
      if (a.mode === "walk") { const b = Math.cos(t * 14 + a.phase * 2); sy *= 1 - b * 0.04; sx *= 1 + b * 0.03; rot = Math.sin(t * 7 + a.phase) * 0.05; }
      if (a.mode === "pose") { rot = -0.18 * a.dir; sx *= 1.08; sy *= 1.08; }
      if (a.mode === "spin") sx *= Math.cos((1.4 - a.modeT) / 1.4 * Math.PI * 4);
      if (a.mode === "wave" || a.mode === "cheer") rot = Math.sin(t * 10) * 0.08;
    }
    if (a.tapSpin > 0) sx *= Math.cos((1 - a.tapSpin) * Math.PI * 2);
    ctx.save();
    ctx.globalAlpha = a.alpha;
    ctx.translate(a.x, a.y);
    ctx.rotate(rot);
    ctx.transform(1, 0, shear, 1, 0, 0);
    ctx.scale(sx * (m === "rocket" ? 1 : a.dir), sy);
    const w = a.w, h = a.h;
    if (m === "rocket") {
      const fl = w * (0.3 + Math.sin(t * 30) * 0.06 + Math.random() * 0.05);
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const gr = ctx.createLinearGradient(-w / 2, 0, -w / 2 - fl, 0);
      gr.addColorStop(0, "rgba(255,240,150,0.95)"); gr.addColorStop(0.5, "rgba(255,140,40,0.8)"); gr.addColorStop(1, "rgba(255,60,40,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-w * 0.42, -h * 0.12); ctx.quadraticCurveTo(-w / 2 - fl, 0, -w * 0.42, h * 0.12); ctx.fill();
      ctx.restore();
    }
    if (m === "swim") {
      // sine-wave tail wag: slice the image and offset the tail-side strips
      const N = 14; const iw = (a.img as HTMLImageElement).naturalWidth || a.img.width; const ih = (a.img as HTMLImageElement).naturalHeight || a.img.height;
      for (let i = 0; i < N; i++) {
        const k = 1 - i / N; const amp = k > 0.55 ? Math.pow((k - 0.55) / 0.45, 1.4) * h * 0.08 : 0;
        const off = Math.sin(t * 9 + a.phase - i * 0.6) * amp;
        ctx.drawImage(a.img, (iw * i) / N, 0, iw / N + 1, ih, -w / 2 + (w * i) / N, -h / 2 + off, w / N + 1, h);
      }
    } else {
      ctx.drawImage(a.img, -w / 2, -h / 2, w, h);
    }
    ctx.restore();
    if (m === "planet") {
      // twinkling stardust around the ring
      for (let i = 0; i < 8; i++) {
        const ang = t * 0.4 + (i / 8) * Math.PI * 2 + a.phase;
        const px = a.x + Math.cos(ang) * a.w * 0.58, py = a.y + Math.sin(ang) * a.h * 0.22 - Math.cos(ang) * a.h * 0.12;
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i)); ctx.fillStyle = "#fff6c9";
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, 6.28); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if ((a.mode === "wave" || a.mode === "cheer") && !a.leaving) {
      ctx.save(); ctx.font = `${Math.round(a.h * 0.32)}px system-ui, sans-serif`; ctx.textAlign = "center";
      ctx.translate(a.x + a.dir * a.w * 0.45, a.y - a.h * 0.55); ctx.rotate(Math.sin(t * 12) * 0.4);
      ctx.fillText(a.mode === "cheer" ? "🙌" : "👋", 0, 0); ctx.restore();
    }
  }

  private drawParticles() {
    const { ctx } = this;
    for (const p of this.particles) {
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.5);
      if (p.kind === "bubble") { ctx.strokeStyle = p.color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.28); ctx.stroke(); }
      else if (p.kind === "heart") { ctx.font = `${p.size}px system-ui, sans-serif`; ctx.fillText("💖", p.x, p.y); }
      else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.kind === "spark" ? k : 1), 0, 6.28); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  private drawLabels(a: Actor) {
    if (a.leaving) return;
    const plate = a.arrive > 0 ? (a.name ? `${a.name}'s ${a.def.short}` : `New ${a.def.short}!`) : a.showName > 0 ? (a.name ?? a.def.short) : null;
    if (!plate) return;
    const { ctx, H } = this;
    const fade = a.arrive > 0 ? Math.min(1, a.arrive / 1.5) : Math.min(1, a.showName / 0.5);
    const fs = Math.max(16, Math.round(H * 0.026));
    ctx.font = `700 ${fs}px Fredoka, Nunito, system-ui, sans-serif`;
    const tw = ctx.measureText(plate).width; const pw = tw + fs * 1.4, ph = fs * 1.7;
    const x = Math.min(this.W - pw / 2 - 8, Math.max(pw / 2 + 8, a.x));
    // Sit just under the character; flip above only when it would fall off the bottom.
    const bob = Math.sin(this.t * 2) * 4;
    const below = a.y + a.h * 0.58 + ph / 2 + bob;
    const y = below + ph / 2 + 8 <= H ? below : Math.max(ph, a.y - a.h * 0.62 - ph / 2 - bob);
    ctx.globalAlpha = fade;
    ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.strokeStyle = "#ff7a59"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, ph / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#24324a"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(plate, x, y + 1);
    ctx.globalAlpha = 1; ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
  }
}

function hexToRgb(h: string): [number, number, number] {
  const m = h.replace("#", "");
  const v = parseInt(m.length === 3 ? m.split("").map((ch) => ch + ch).join("") : m.slice(0, 6), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function hexA(h: string, a: number) { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; }
function mix(a: string, b: string, t: number) {
  const p = hexToRgb(a), q = hexToRgb(b);
  return `rgb(${p.map((v, i) => Math.round(v + ((q[i] ?? 0) - v) * t)).join(",")})`;
}
