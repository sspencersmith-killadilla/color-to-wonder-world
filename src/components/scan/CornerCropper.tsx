import { useEffect, useRef } from "react";
import type { Pt } from "@/lib/image-processing";

// Shows the photo with four draggable corner handles (normalized 0..1 coords).
export function CornerCropper({ source, corners, onChange }: {
  source: HTMLCanvasElement; corners: Pt[]; onChange: (c: Pt[]) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    c.width = source.width; c.height = source.height;
    c.getContext("2d")!.drawImage(source, 0, 0);
  }, [source]);

  const move = (e: React.PointerEvent) => {
    if (drag.current === null || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    onChange(corners.map((p, i) => (i === drag.current ? { x, y } : p)));
  };

  const labels = ["top-left", "top-right", "bottom-right", "bottom-left"];
  return (
    <div
      ref={boxRef}
      className="relative mx-auto w-full touch-none select-none overflow-hidden rounded-2xl bg-foreground/5"
      style={{ aspectRatio: `${source.width} / ${source.height}`, maxHeight: "60vh", maxWidth: `calc(60vh * ${source.width / source.height})` }}
      onPointerMove={move}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
        <polygon
          points={corners.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="color-mix(in oklab, var(--primary) 18%, transparent)" stroke="var(--secondary)" strokeWidth="0.006" vectorEffect="non-scaling-stroke"
          style={{ strokeWidth: 3 }}
        />
      </svg>
      {corners.map((p, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Drag the ${labels[i]} corner`}
          className="absolute flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-card bg-secondary/80 shadow-lg active:scale-110"
          style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
          onPointerDown={(e) => { drag.current = i; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
        >
          <span className="size-3 rounded-full bg-card" />
        </button>
      ))}
    </div>
  );
}
