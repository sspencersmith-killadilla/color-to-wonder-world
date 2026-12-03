import { useMemo } from "react";

const COLORS = ["var(--secondary)", "var(--accent)", "var(--primary)", "var(--success)", "var(--destructive)"];

export function Confetti({ count = 80 }: { count?: number }) {
  const pieces = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100, delay: Math.random() * 0.8, dur: 2.2 + Math.random() * 1.8,
      dx: `${(Math.random() - 0.5) * 30}vw`, size: 8 + Math.random() * 10, color: COLORS[i % COLORS.length], round: Math.random() < 0.4,
    })),
    [count],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block motion-reduce:hidden"
          style={{
            left: `${p.left}%`, width: p.size, height: p.size * (p.round ? 1 : 0.5), background: p.color,
            borderRadius: p.round ? "999px" : "2px", animation: `confetti-fall ${p.dur}s ${p.delay}s ease-in forwards`,
            ["--dx" as string]: p.dx,
          }}
        />
      ))}
    </div>
  );
}
