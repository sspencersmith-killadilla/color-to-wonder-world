// StoryWorld Live canvas engine: procedural parallax panorama + animated characters.
// Pure browser code; created inside useEffect only.
import { getCharacter, type CharacterDef } from "@/lib/characters/registry";
import { chime } from "./sound";

type Img = HTMLImageElement | HTMLCanvasElement;
type Mode = "walk" | "pose" | "hop" | "wave" | "spin" | "cheer" | "fly" | "low" | "orbit";

interface Actor {
  id: string; def: CharacterDef; img: Img | null; name: string | null; isSample: boolean; born: number;
  x: number; y: number; vx: number; vy: number; baseY: number; targetY: number;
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

  private buildScene() {
    const { W, H } = this; const Z = this.Z;
    this.stars = Array.from({ length: Math.round(W / 9) }, () => ({ x: rand(-40, W + 40), y: rand(0, Z.skyTop), r: rand(0.6, 2.2), tw: rand(0, 6.28) }));
    this.clouds = Array.from({ length: 9 }, (_, i) => ({ x: rand(0, W), y: rand(Z.skyTop - H * 0.02, Z.skyBot), s: rand(0.6, 1.3) * H * 0.05, speed: rand(6, 16), layer: i % 2 }));
    const cx = W * 0.5;
    this.towers = [
      { x: cx - H * 0.2, y: Z.horizon, h: H * 0.2 }, { x: cx + H * 0.2, y: Z.horizon, h: H * 0.2 },
      { x: cx - H * 0.08, y: Z.horizon, h: H * 0.27 }, { x: cx + H * 0.08, y: Z.horizon, h: H * 0.27 },
    ];
    const pad = 60;
    const c = document.createElement("canvas");
    c.width = Math.round((W + pad * 2) * this.dpr); c.height = Math.round(H * this.dpr);
    const g = c.getContext("2d")!;
    g.scale(this.dpr, this.dpr); g.translate(pad, 0);
    const css = getComputedStyle(document.documentElement);
    const v = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    // sky: space → day sky
    const sky = g.createLinearGradient(0, 0, 0, Z.horizon);
    sky.addColorStop(0, v("--world-space", "#140f3a")); sky.addColorStop(0.3, v("--world-space-2", "#3b2f86"));
    sky.addColorStop(0.42, v("--world-sky-top", "#6fb7ff")); sky.addColorStop(1, v("--world-sky", "#c9f0ff"));
    g.fillStyle = sky; g.fillRect(-pad, 0, W + pad * 2, Z.horizon + 2);
    // sun glow
    const sun = g.createRadialGradient(W * 0.85, Z.skyTop + H * 0.04, 0, W * 0.85, Z.skyTop + H * 0.04, H * 0.12);
    sun.addColorStop(0, "rgba(255,240,170,0.9)"); sun.addColorStop(1, "rgba(255,240,170,0)");
    g.fillStyle = sun; g.fillRect(-pad, 0, W + pad * 2, Z.horizon);
    // far hills
    g.fillStyle = v("--world-hill-far", "#8fd19e");
    g.beginPath(); g.moveTo(-pad, Z.horizon);
    for (let x = -pad; x <= W + pad; x += 40) g.lineTo(x, Z.horizon - H * 0.035 - Math.sin(x / 140) * H * 0.02);
    g.lineTo(W + pad, Z.horizon + 4); g.lineTo(-pad, Z.horizon + 4); g.fill();
    this.drawCastle(g, cx, Z.horizon);
    // grounds
    const grass = g.createLinearGradient(0, Z.horizon, 0, Z.oceanTop);
    grass.addColorStop(0, v("--world-grass", "#6cc66a")); grass.addColorStop(1, v("--world-grass-2", "#3fa35a"));
    g.fillStyle = grass; g.beginPath(); g.moveTo(-pad, Z.horizon);
    for (let x = -pad; x <= W + pad; x += 30) g.lineTo(x, Z.horizon - Math.sin(x / 210 + 1) * H * 0.012);
    g.lineTo(W + pad, Z.oceanTop + 10); g.lineTo(-pad, Z.oceanTop + 10); g.fill();
    // moat + drawbridge
    g.fillStyle = "#4aa8d8"; g.fillRect(cx - H * 0.26, Z.horizon + H * 0.008, H * 0.52, H * 0.018);
    g.fillStyle = "#9a6b3f"; g.fillRect(cx - H * 0.035, Z.horizon - H * 0.002, H * 0.07, H * 0.035);
    g.strokeStyle = "#6e4a2a"; g.lineWidth = 2;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(cx - H * 0.035, Z.horizon + i * H * 0.007); g.lineTo(cx + H * 0.035, Z.horizon + i * H * 0.007); g.stroke(); }
    // path
    g.fillStyle = "rgba(240,215,160,0.65)";
    g.beginPath(); g.ellipse(cx, Z.groundBot - H * 0.01, W * 0.48, H * 0.022, 0, 0, Math.PI * 2); g.fill();
    // flowers
    for (let i = 0; i < W / 22; i++) {
      g.fillStyle = pick(["#ffd23f", "#ff7eb6", "#ffffff", "#ff8a3d"]);
      g.beginPath(); g.arc(rand(-pad, W + pad), rand(Z.horizon + H * 0.03, Z.oceanTop - 6), rand(1.5, 3.5), 0, 6.28); g.fill();
    }
    // ocean
    const sea = g.createLinearGradient(0, Z.oceanTop, 0, H);
    sea.addColorStop(0, v("--world-sea", "#2cc3d6")); sea.addColorStop(1, v("--world-sea-deep", "#0b4f8a"));
    g.fillStyle = sea; g.fillRect(-pad, Z.oceanTop, W + pad * 2, H - Z.oceanTop);
    g.fillStyle = "#e9d39a"; g.beginPath(); g.moveTo(-pad, H);
    for (let x = -pad; x <= W + pad; x += 30) g.lineTo(x, H - H * 0.03 - Math.sin(x / 90) * H * 0.008);
    g.lineTo(W + pad, H); g.fill();
    for (let i = 0; i < W / 70; i++) {
      const x = rand(0, W), hh = rand(H * 0.04, H * 0.09);
      g.strokeStyle = pick(["#2e9e5b", "#3cb371", "#1f7a4d"]); g.lineWidth = rand(4, 8); g.lineCap = "round";
      g.beginPath(); g.moveTo(x, H - H * 0.02); g.quadraticCurveTo(x + rand(-20, 20), H - hh / 2, x + rand(-10, 10), H - hh); g.stroke();
    }
    this.bg = c;
  }

  private drawCastle(g: CanvasRenderingContext2D, cx: number, base: number) {
    const H = this.H;
    const stone = "#e9dcc7", shade = "#cdbb9f", roof = "#e8556d";
    g.lineWidth = 3; g.strokeStyle = "#8a7457";
    // wall
    g.fillStyle = stone; g.fillRect(cx - H * 0.2, base - H * 0.1, H * 0.4, H * 0.1); g.strokeRect(cx - H * 0.2, base - H * 0.1, H * 0.4, H * 0.1);
    for (let x = cx - H * 0.2; x < cx + H * 0.2; x += H * 0.025) { g.fillRect(x, base - H * 0.115, H * 0.014, H * 0.016); g.strokeRect(x, base - H * 0.115, H * 0.014, H * 0.016); }
    for (const t of this.towers) {
      const tw = t.h > H * 0.22 ? H * 0.06 : H * 0.05;
      g.fillStyle = stone; g.fillRect(t.x - tw / 2, t.y - t.h, tw, t.h); g.strokeRect(t.x - tw / 2, t.y - t.h, tw, t.h);
      g.fillStyle = shade; g.fillRect(t.x + tw / 6, t.y - t.h, tw / 3, t.h);
      g.fillStyle = roof; g.beginPath(); g.moveTo(t.x - tw * 0.65, t.y - t.h); g.lineTo(t.x, t.y - t.h - tw * 1.3); g.lineTo(t.x + tw * 0.65, t.y - t.h); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#3b4a6b"; g.beginPath(); g.arc(t.x, t.y - t.h * 0.6, tw * 0.17, Math.PI, 0); g.lineTo(t.x + tw * 0.17, t.y - t.h * 0.5); g.lineTo(t.x - tw * 0.17, t.y - t.h * 0.5); g.fill();
    }
    // gate
    g.fillStyle = "#5a3d24"; g.beginPath(); g.moveTo(cx - H * 0.035, base); g.lineTo(cx - H * 0.035, base - H * 0.05); g.arc(cx, base - H * 0.05, H * 0.035, Math.PI, 0); g.lineTo(cx + H * 0.035, base); g.fill();
  }

  // ---------- actors ----------
  private sizeActor(a: Actor) {
    a.h = a.def.size * this.H;
    const iw = a.img ? (a.img as HTMLImageElement).naturalWidth || a.img.width : 1;
    const ih = a.img ? (a.img as HTMLImageElement).naturalHeight || a.img.height : 1;
    a.w = Math.min(a.h * 1.8, a.h * (iw / Math.max(1, ih)));
    if (a.w / a.h > 1.4) a.h = a.w / 1.4;
  }

  has(id: string) { return this.actors.some((a) => a.id === id && !a.leaving); }
  patronIds() { return this.actors.filter((a) => !a.isSample && !a.leaving).map((a) => a.id); }

  add(opts: { id: string; characterId: string; name: string | null; img: Img; isSample: boolean; arrive: boolean }) {
    const def = getCharacter(opts.characterId);
    if (!def || this.has(opts.id)) return;
    const Z = this.Z; const { W } = this;
    const a: Actor = {
      id: opts.id, def, img: opts.img, name: opts.name, isSample: opts.isSample, born: performance.now(),
      x: rand(W * 0.1, W * 0.9), y: 0, vx: 0, vy: 0, baseY: 0, targetY: 0, h: 0, w: 0, dir: Math.random() < 0.5 ? 1 : -1,
      phase: rand(0, 6.28), angle: 0, mode: "walk", modeT: 0, nextMode: rand(4, 9), tapSpin: 0, showName: 0,
      arrive: opts.arrive ? 10 : 0, pop: opts.arrive ? 0 : 1, leaving: false, alpha: 1, cooldown: rand(3, 10), meetCd: rand(2, 6), puffT: rand(4, 9), orbit: null,
    };
    this.sizeActor(a);
    const m = def.motion;
    if (m === "swim") { a.baseY = rand(Z.oceanTop + a.h * 0.7, Z.oceanBot - a.h * 0.6); a.vx = a.dir * rand(40, 70); }
    else if (m === "rocket") { a.baseY = rand(Z.spaceTop + a.h, Z.spaceBot); a.vx = a.dir * rand(70, 100); a.vy = rand(-25, 25); }
    else if (m === "planet") { a.baseY = rand(Z.spaceTop + a.h * 0.6, Z.spaceBot); a.vx = a.dir * rand(6, 12); a.x = this.spacedX(a); }
    else if (m === "bird") { a.baseY = rand(Z.skyTop + a.h * 0.5, Z.skyBot - a.h * 0.3); a.vx = a.dir * rand(60, 90); }
    else if (m === "dragon") { a.baseY = rand(Z.skyTop + a.h * 0.4, Z.skyBot - a.h * 0.2); a.vx = a.dir * rand(45, 65); a.mode = "fly"; }
    else { a.baseY = rand(Z.groundTop, Z.groundBot); a.vx = a.dir * rand(28, 42); }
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
    const m = a.def.motion;
    return m === "planet" ? 0 : m === "rocket" ? 1 : m === "bird" ? 2 : m === "dragon" ? 4 : m === "swim" ? 5 : 3;
  }

  private spacedX(a: Actor) {
    const planets = this.actors.filter((p) => p.def.motion === "planet");
    let best = a.x, bestD = -1;
    for (let i = 0; i < 12; i++) {
      const x = rand(this.W * 0.08, this.W * 0.92);
      const d = Math.min(...planets.map((p) => Math.abs(p.x - x)), 1e9);
      if (d > bestD) { bestD = d; best = x; }
    }
    return best;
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
    const ground = this.actors.filter((a) => a.def.zone === "kingdom" && a.def.motion !== "dragon" && !a.leaving);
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
      if (m === "swim") {
        a.x += a.vx * dt;
        if ((a.x > W - a.w * 0.5 && a.vx > 0) || (a.x < a.w * 0.5 && a.vx < 0)) a.vx = -a.vx;
        if (Math.random() < dt * 0.15) a.targetY = rand(Z.oceanTop + a.h * 0.7, Z.oceanBot - a.h * 0.6);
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
          if ((a.y < Z.spaceTop + a.h * 0.4 && a.vy < 0) || (a.y > Z.spaceBot && a.vy > 0)) a.vy = -a.vy;
          if (a.x > W + a.w) { a.x = -a.w; a.y = rand(Z.spaceTop + a.h, Z.spaceBot); }
          if (a.x < -a.w) { a.x = W + a.w; a.y = rand(Z.spaceTop + a.h, Z.spaceBot); }
          a.angle = Math.atan2(a.vy, a.vx);
          if (a.cooldown <= 0) {
            const p = this.actors.find((q) => q.def.motion === "planet" && !q.leaving && Math.hypot(q.x - a.x, q.y - a.y) < q.h * 1.3);
            if (p) a.orbit = { p, r: Math.max(p.h * 0.85, Math.hypot(p.x - a.x, p.y - a.y)), a: Math.atan2(a.y - p.y, a.x - p.x), spin: Math.random() < 0.5 ? 1 : -1, done: 0 };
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
        if (a.mode === "fly" && a.modeT <= 0 && Math.random() < dt * 0.06) { a.mode = "low"; a.modeT = 5; a.targetY = Z.horizon - a.h * 0.2; }
        if (a.mode === "low" && a.modeT <= 0) { a.mode = "fly"; a.modeT = rand(8, 14); a.targetY = rand(Z.skyTop + a.h * 0.4, Z.skyBot - a.h * 0.2); }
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
    // gentle separation within each zone
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]!; if (a.leaving || a.orbit) continue;
      for (let j = i + 1; j < this.actors.length; j++) {
        const b = this.actors[j]!; if (b.leaving || b.orbit || a.def.zone !== b.def.zone) continue;
        const groundA = a.def.zone === "kingdom" && a.def.motion !== "dragon";
        const groundB = b.def.zone === "kingdom" && b.def.motion !== "dragon";
        if (groundA !== groundB) continue;
        const min = a.def.motion === "planet" && b.def.motion === "planet" ? (a.w + b.w) * 1.2 : (a.w + b.w) * 0.42;
        const dx = b.x - a.x, dy = groundA ? 0 : b.baseY - a.baseY;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < min) {
          const push = (min - d) * dt * 0.8;
          a.x -= (dx / d) * push; b.x += (dx / d) * push;
          if (!groundA) { a.baseY -= (dy / d) * push * 0.5; b.baseY += (dy / d) * push * 0.5; }
          if (a.def.motion === "planet" && b.def.motion === "planet" && Math.sign(a.vx) === Math.sign(b.vx)) b.vx = -b.vx;
        }
      }
    }
    for (const a of this.actors) {
      if (a.leaving) continue;
      if (a.def.motion !== "rocket" && a.def.motion !== "knight" && a.def.motion !== "princess") a.dir = a.vx >= 0 ? 1 : -1;
    }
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
      if (p.kind === "bubble") { p.x += Math.sin(this.t * 3 + p.y * 0.05) * 0.3; if (p.y < this.Z.oceanTop) p.life = 0; }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const c of this.clouds) { c.x += c.speed * (c.layer ? 1.6 : 1) * dt; if (c.x - c.s * 3 > W) c.x = -c.s * 3; }
  }

  // ---------- drawing ----------
  private draw() {
    const { ctx, W, H, t } = this; const Z = this.Z;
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
      ctx.fillStyle = c.layer ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.7)";
      const x = c.x + camX * (c.layer ? 0.7 : 0.45);
      ctx.beginPath();
      ctx.arc(x, c.y, c.s, 0, 6.28); ctx.arc(x + c.s * 1.1, c.y - c.s * 0.35, c.s * 0.95, 0, 6.28);
      ctx.arc(x + c.s * 2.1, c.y, c.s * 0.85, 0, 6.28); ctx.fill();
    }
    // flags
    for (const tw of this.towers) {
      const fx = tw.x + camX * 0.3, fy = tw.y - tw.h - H * 0.075;
      ctx.strokeStyle = "#6b5640"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy + H * 0.012); ctx.lineTo(fx, fy - H * 0.02); ctx.stroke();
      ctx.fillStyle = "#ffcc33"; ctx.beginPath(); ctx.moveTo(fx, fy - H * 0.02);
      const L = H * 0.03;
      for (let i = 0; i <= 6; i++) ctx.lineTo(fx + (L * i) / 6, fy - H * 0.02 + Math.sin(t * 6 - i * 0.9 + tw.x) * 2 + (i * H * 0.006) / 6);
      for (let i = 6; i >= 0; i--) ctx.lineTo(fx + (L * i) / 6, fy - H * 0.004 + Math.sin(t * 6 - i * 0.9 + tw.x) * 2 - (i * H * 0.006) / 6);
      ctx.fill();
    }
    // sunbeams in the ocean
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      const bx = W * (0.12 + i * 0.2) + Math.sin(t * 0.3 + i) * 30;
      const gr = ctx.createLinearGradient(0, Z.oceanTop, 0, H);
      gr.addColorStop(0, "rgba(255,255,220,0.16)"); gr.addColorStop(1, "rgba(255,255,220,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx - 25, Z.oceanTop); ctx.lineTo(bx + 25, Z.oceanTop); ctx.lineTo(bx + 120, H); ctx.lineTo(bx + 20, H); ctx.fill();
    }
    ctx.restore();
    // wave line
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 16) ctx.lineTo(x, Z.oceanTop + Math.sin(x / 40 + t * 1.5) * 3);
    ctx.stroke();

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
    const y = Math.max(ph, a.y - a.h * 0.62 - ph / 2 - Math.sin(this.t * 2) * 4);
    ctx.globalAlpha = fade;
    ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.strokeStyle = "#ff7a59"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, ph / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#24324a"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(plate, x, y + 1);
    ctx.globalAlpha = 1; ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
  }
}
