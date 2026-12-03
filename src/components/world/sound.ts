// Synthesized Web Audio chimes — no audio files.
let ctx: AudioContext | null = null;

export function unlockAudio() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

export function chime(kind: "arrive" | "tap" | "sparkle") {
  if (!ctx || ctx.state !== "running") return;
  const notes = kind === "arrive" ? [523.25, 659.25, 783.99, 1046.5] : kind === "tap" ? [880] : [1318.5, 1568];
  const now = ctx.currentTime;
  notes.forEach((f, i) => {
    const o = ctx!.createOscillator(); const g = ctx!.createGain();
    o.type = "sine"; o.frequency.value = f;
    const st = now + i * 0.11;
    g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(0.12, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.9);
    o.connect(g).connect(ctx!.destination); o.start(st); o.stop(st + 1);
  });
}
