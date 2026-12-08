import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eraser, GripHorizontal, PenLine, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AREA_PRESETS, CLASSIC_AREAS, PATH_SAMPLES, samplePath, worldAreasSchema, type WorldAreas } from "@/lib/world-areas";
import { ZONE_IDS, type ZoneId } from "@/lib/characters/registry";
import { getWorldImage, updateWorldAreas } from "@/lib/world.functions";

const LABELS: Record<ZoneId, string> = { space: "Space", sky: "Sky", kingdom: "Land", ocean: "Sea" };
const TONES: Record<ZoneId, string> = { space: "area-space", sky: "area-sky", kingdom: "area-land", ocean: "area-sea" };
export function WorldAreaEditor({ image, value, onChange }: { image: string | null; value: WorldAreas; onChange: (v: WorldAreas) => void }) {
  const [selected, setSelected] = useState<ZoneId>("sky");
  const [walking, setWalking] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [stroke, setStroke] = useState<{ x: number; y: number }[]>([]);
  const strokeRef = useRef<{ x: number; y: number }[]>([]);
  const band = value[selected];
  const pathName = selected === "kingdom" ? "walking path" : selected === "ocean" ? "swimming path" : "flying path";
  const setPath = (zone: ZoneId, path: number[] | null) => {
    const paths = { ...value.paths };
    if (path) paths[zone] = path; else delete paths[zone];
    const next: WorldAreas = { ...value };
    if (Object.keys(paths).length) next.paths = paths; else delete next.paths;
    onChange(next);
  };
  const point = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; };
  const finishStroke = () => {
    const path = samplePath(strokeRef.current);
    strokeRef.current = []; setStroke([]);
    if (!path || !band) { toast.error("Draw across most of the picture, from one side toward the other."); return; }
    // Keep the drawn path inside its area.
    setPath(selected, path.map((y) => Math.round(Math.max(band.top, Math.min(band.bottom, y)) * 1000) / 1000));
    setDrawing(false);
    toast.success(`${LABELS[selected]} ${pathName} drawn.`);
  };
  const line = (ys: number[]) => ys.map((y, i) => `${(i / (PATH_SAMPLES - 1)) * 100},${y * 100}`).join(" ");
  const changeBand = (zone: ZoneId, top: number, bottom: number) => {
    const groundLine = zone === "kingdom" ? Math.max(top, Math.min(bottom, value.groundLine)) : value.groundLine;
    onChange({ ...value, [zone]: { top, bottom }, groundLine });
  };
  const move = (edge: "top" | "bottom" | "groundLine", n: number) => {
    if (!band) return;
    const pos = Math.round(Math.max(0, Math.min(1, n)) * 100) / 100;
    if (edge === "groundLine") onChange({ ...value, groundLine: Math.max(band.top, Math.min(band.bottom, pos)) });
    else if (edge === "top") changeBand(selected, Math.min(pos, band.bottom - 0.1), band.bottom);
    else changeBand(selected, band.top, Math.max(pos, band.top + 0.1));
  };
  const markers = drawing ? [] : band ? (selected === "kingdom" && walking ? [{ edge: "groundLine" as const, pos: value.groundLine, label: "Walking line" }] : [
    { edge: "top" as const, pos: band.top, label: `${LABELS[selected]} top` },
    { edge: "bottom" as const, pos: band.bottom, label: `${LABELS[selected]} bottom` },
  ]) : [];
  return <div className="grid gap-4">
    <div className="flex flex-wrap gap-2" aria-label="Area presets">
      {AREA_PRESETS.map((p) => <Button key={p.id} variant={JSON.stringify(value) === JSON.stringify(p.areas) ? "secondary" : "outline"} className="min-h-12" onClick={() => { onChange(structuredClone(p.areas)); setSelected(ZONE_IDS.find((z) => p.areas[z]) ?? "sky"); }}>{p.label}</Button>)}
    </div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {ZONE_IDS.map((zone) => <label key={zone} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-border px-3">
        <span className="font-semibold">{LABELS[zone]}</span>
        <Switch aria-label={`Enable ${LABELS[zone]}`} checked={!!value[zone]} disabled={!!value[zone] && ZONE_IDS.filter((z) => value[z]).length === 1}
          onCheckedChange={(on) => { const next = { ...value, [zone]: on ? CLASSIC_AREAS[zone] : null }; if (zone === "kingdom" && on) next.groundLine = CLASSIC_AREAS.groundLine; onChange(next); if (on) setSelected(zone); else setSelected(ZONE_IDS.find((z) => next[z]) ?? "sky"); }} />
      </label>)}
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Selected area">
      {ZONE_IDS.filter((z) => value[z]).map((z) => <Button key={z} variant={selected === z && !walking ? "default" : "outline"} className="min-h-12" aria-pressed={selected === z && !walking} onClick={() => { setSelected(z); setWalking(false); setDrawing(false); }}>{LABELS[z]} markers</Button>)}
      {value.kingdom && <Button variant={walking && selected === "kingdom" ? "default" : "outline"} className="min-h-12" onClick={() => { setSelected("kingdom"); setWalking(true); setDrawing(false); }}>Walking line</Button>}
    </div>
    <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted" aria-label="World area preview">
      {image && <img src={image} alt="World background with area markers" className="absolute inset-0 h-full w-full object-cover" />}
      {ZONE_IDS.map((zone) => { const b = value[zone]; return b ? <div key={zone} className={`world-area-band ${TONES[zone]} pointer-events-none absolute inset-x-0 border-y-2`} style={{ top: `${b.top * 100}%`, height: `${(b.bottom - b.top) * 100}%` }}><span className="absolute left-2 top-1 rounded bg-card/90 px-2 text-xs font-semibold text-foreground">{LABELS[zone]}</span></div> : null; })}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {ZONE_IDS.map((z) => { const p = value[z] ? value.paths?.[z] : undefined; return p ? <polyline key={z} points={line(p)} fill="none" vectorEffect="non-scaling-stroke" className={`world-area-path ${TONES[z]}`} strokeWidth={z === selected ? 5 : 3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={z === selected ? undefined : "8 6"} /> : null; })}
        {stroke.length > 1 && <polyline points={stroke.map((p) => `${p.x * 100},${p.y * 100}`).join(" ")} fill="none" vectorEffect="non-scaling-stroke" className={`world-area-path ${TONES[selected]}`} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
      {drawing && <div data-testid="path-drawing-surface" className="absolute inset-0 cursor-crosshair touch-none" aria-label={`Draw the ${LABELS[selected]} ${pathName}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); strokeRef.current = [point(e)]; setStroke(strokeRef.current); }}
        onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; strokeRef.current = [...strokeRef.current, point(e)]; setStroke(strokeRef.current); }}
        onPointerUp={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) finishStroke(); }}>
        <p className="absolute inset-x-0 top-2 mx-auto w-fit rounded-full bg-card/90 px-3 py-1 text-sm font-semibold text-foreground">Draw the {pathName} with your finger or mouse</p>
      </div>}
      {markers.map((m) => <Button key={m.edge} variant="outline" role="slider" aria-label={m.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(m.pos * 100)}
        className={`world-area-marker ${TONES[selected]} absolute ${m.edge === "groundLine" ? "inset-x-0" : m.edge === "top" ? "left-0 w-1/2" : "right-0 w-1/2"} h-12 touch-none rounded-none border-x-0 border-y-2 bg-card/85 px-2 text-xs text-foreground sm:text-sm`}
        style={{ top: `clamp(0px, calc(${m.pos * 100}% - 24px), calc(100% - 48px))` }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const r = e.currentTarget.parentElement?.getBoundingClientRect(); if (r) move(m.edge, (e.clientY - r.top) / r.height); }}
        onKeyDown={(e) => { if (["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) { e.preventDefault(); move(m.edge, e.key === "Home" ? 0 : e.key === "End" ? 1 : m.pos + (e.key === "ArrowUp" ? -0.01 : 0.01)); } }}>
        <GripHorizontal className="size-4 shrink-0" /><span className="truncate">{m.label} · {Math.round(m.pos * 100)}%</span>
      </Button>)}
    </div>
    {band && <div className="flex flex-wrap items-center gap-2">
      <Button variant={drawing ? "default" : "outline"} className="min-h-12" aria-pressed={drawing} onClick={() => { setDrawing(!drawing); strokeRef.current = []; setStroke([]); }}><PenLine />{drawing ? "Cancel drawing" : `Draw ${LABELS[selected]} ${pathName}`}</Button>
      {value.paths?.[selected] && <Button variant="outline" className="min-h-12" onClick={() => setPath(selected, null)}><Eraser />Use straight {selected === "kingdom" ? "walking line" : "area"} instead</Button>}
      <p className="text-sm text-muted-foreground">{value.paths?.[selected] ? `Characters follow the drawn ${pathName}.` : selected === "kingdom" ? "Walkers use the straight walking line." : "Characters roam the whole area."}</p>
    </div>}
    {band && <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-2"><span>{LABELS[selected]} range · {Math.round(band.top * 100)}–{Math.round(band.bottom * 100)}%</span><Slider min={0} max={100} step={1} minStepsBetweenThumbs={10} value={[Math.round(band.top * 100), Math.round(band.bottom * 100)]} aria-label={`${LABELS[selected]} range`} onValueChange={(v) => { const [top, bottom] = v; if (top !== undefined && bottom !== undefined) changeBand(selected, top / 100, bottom / 100); }} /></label>
      {selected === "kingdom" && <label className="grid gap-2"><span>Walking line · {Math.round(value.groundLine * 100)}%</span><Slider min={Math.round(band.top * 100)} max={Math.round(band.bottom * 100)} step={1} value={[Math.round(value.groundLine * 100)]} aria-label="Walking line position" onValueChange={(v) => move("groundLine", (v[0] ?? 72) / 100)} /></label>}
    </div>}
  </div>;
}

export function EditWorldAreas({ pin, world, onClose }: { pin: string; world: { id: string; label: string; areas: WorldAreas | null }; onClose: () => void }) {
  const [value, setValue] = useState<WorldAreas>(structuredClone(world.areas ?? CLASSIC_AREAS));
  const fetchImage = useServerFn(getWorldImage);
  const save = useServerFn(updateWorldAreas);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["world-image", world.id], queryFn: () => fetchImage({ data: { id: world.id } }) });
  const mutation = useMutation({ mutationFn: () => save({ data: { pin, id: world.id, areas: value } }), onSuccess: () => { void qc.invalidateQueries({ queryKey: ["catalog"] }); toast.success("World areas saved."); onClose(); }, onError: () => toast.error("Couldn't save world areas. Please try again.") });
  return <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending) onClose(); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl"><DialogHeader><DialogTitle>World areas — {world.label}</DialogTitle></DialogHeader>
    {q.isPending ? <p>Loading picture…</p> : q.isError ? <Button variant="outline" onClick={() => void q.refetch()}>Retry picture</Button> : <WorldAreaEditor image={q.data?.image ?? null} value={value} onChange={setValue} />}
    <Button className="min-h-12" disabled={q.isPending || q.isError || mutation.isPending || !worldAreasSchema.safeParse(value).success} onClick={() => mutation.mutate()}><Save />{mutation.isPending ? "Saving…" : "Save world areas"}</Button>
  </DialogContent></Dialog>;
}