import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useCatalog } from "@/hooks/use-catalog";
import {
  ART_DATA_URL, MOTION_IDS, MOTION_LABELS, ZONE_IDS, ZONE_LABELS, customToDef, type MotionId, type ZoneId,
} from "@/lib/characters/registry";
import { sheetSvg } from "@/lib/characters/sheet";
import { THEMES } from "@/lib/themes";
import { addCustomCharacter, removeCustomCharacter } from "@/lib/world.functions";

const MAX_ART_CHARS = 700_000;
const DEFAULT_MOTION: Record<ZoneId, MotionId> = { space: "rocket", sky: "bird", kingdom: "knight", ocean: "swim" };

/** Shrink raster line art and return a PNG data URL; SVGs pass through untouched. */
async function fileToArt(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error("read"));
    r.readAsDataURL(file);
  });
  if (file.type === "image/svg+xml") return raw;
  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("decode")); img.src = raw; });
  const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}

export function ContentStudio({ pin, theme, onTheme }: { pin: string; theme: string; onTheme: (id: string) => void }) {
  const qc = useQueryClient();
  const { characters } = useCatalog();
  const custom = characters.filter((c) => c.custom);
  const add = useServerFn(addCustomCharacter);
  const remove = useServerFn(removeCustomCharacter);
  const [label, setLabel] = useState("");
  const [zone, setZone] = useState<ZoneId>("kingdom");
  const [motion, setMotion] = useState<MotionId>("knight");
  const [size, setSize] = useState(12);
  const [art, setArt] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState(0);

  const labelOk = /^[A-Za-z][A-Za-z ']{1,27}$/.test(label.trim());
  const preview = art ? customToDef({ id: "c-preview", label: label.trim() || "New character", zone, motion, size: size / 100, artData: art }) : null;

  const create = useMutation({
    mutationFn: () => add({ data: { pin, label: label.trim(), zone, motion, size: size / 100, artData: art ?? "" } }),
    onSuccess: () => {
      toast.success("Added! It's on the Coloring Sheets page and in the scanner now.");
      setLabel(""); setArt(null); setFileKey((k) => k + 1);
      void qc.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: () => toast.error("Couldn't add that sheet. Please try again."),
  });
  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { pin, id } }),
    onSuccess: () => { toast.success("Removed from the sheets and scanner."); void qc.invalidateQueries({ queryKey: ["catalog"] }); },
    onError: () => toast.error("Couldn't remove it. Please try again."),
  });

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/svg+xml", "image/png", "image/jpeg"].includes(file.type)) { toast.error("Please choose an SVG, PNG or JPG file."); return; }
    try {
      const data = await fileToArt(file);
      if (!ART_DATA_URL.test(data)) throw new Error("format");
      if (data.length > MAX_ART_CHARS) { toast.error("That file is too large. Try a simpler drawing or a smaller image."); return; }
      setArt(data);
      if (!label) setLabel(file.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z ]+/g, " ").trim().slice(0, 28));
    } catch { toast.error("Couldn't read that file."); }
  };

  return (
    <>
      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <h2 className="text-2xl font-bold">World theme</h2>
        <p className="mt-1 text-muted-foreground">Changes the scenery on the TV right away. Every character still fits.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {THEMES.map((t) => {
            const on = t.id === theme;
            return (
              <button
                key={t.id} type="button" aria-pressed={on} onClick={() => !on && onTheme(t.id)}
                className={`relative flex min-h-28 flex-col overflow-hidden rounded-2xl border-4 text-left transition-transform ${on ? "border-secondary scale-[1.02]" : "border-transparent hover:border-primary"}`}
              >
                <span className="h-16 w-full" style={{ background: `linear-gradient(${t.c.space2}, ${t.c.skyTop} 35%, ${t.c.sky} 55%, ${t.c.grass} 56%, ${t.c.grass2} 72%, ${t.c.sea} 73%, ${t.c.seaDeep})` }} />
                <span className="flex items-center gap-2 bg-muted px-3 py-2 font-display text-lg">
                  <span aria-hidden>{t.emoji}</span><span className="min-w-0 truncate">{t.label}</span>
                  {on && <Check className="ml-auto size-5 shrink-0 text-secondary" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <h2 className="text-2xl font-bold">Add a coloring sheet</h2>
        <p className="mt-1 text-muted-foreground">
          Upload black line art on a white or clear background (SVG works best; PNG or JPG are fine). We add the corner marks and title for you.
        </p>
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="grid content-start gap-4">
            <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-primary/5 p-4 font-display text-lg text-primary">
              <ImagePlus /> {art ? "Choose a different picture" : "Choose line art"}
              <input key={fileKey} type="file" accept="image/svg+xml,image/png,image/jpeg" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
            <label className="grid gap-1">
              <span className="font-display text-lg">Name on the sheet</span>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={28} placeholder="Friendly Turtle" className="h-12 text-lg" />
              {label && !labelOk && <span className="text-sm text-destructive">Letters and spaces only, 2–28 characters.</span>}
            </label>
            <div className="grid gap-1">
              <span className="font-display text-lg">Where does it live?</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ZONE_IDS.map((z) => (
                  <Button key={z} type="button" size="lg" variant={zone === z ? "default" : "outline"} className="min-h-12"
                    onClick={() => { setZone(z); setMotion(DEFAULT_MOTION[z]); }}>{ZONE_LABELS[z]}</Button>
                ))}
              </div>
            </div>
            <div className="grid gap-1">
              <span className="font-display text-lg">How does it move?</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {MOTION_IDS.map((m) => (
                  <Button key={m} type="button" size="lg" variant={motion === m ? "secondary" : "outline"} className="min-h-12" onClick={() => setMotion(m)}>{MOTION_LABELS[m]}</Button>
                ))}
              </div>
            </div>
            <label className="grid gap-2">
              <span className="font-display text-lg">Size on the TV</span>
              <Slider min={6} max={20} step={1} value={[size]} onValueChange={(v) => setSize(v[0] ?? 12)} aria-label="Size on the TV" />
            </label>
            <Button size="lg" className="min-h-14 text-lg" disabled={!art || !labelOk || create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? "Adding…" : "Add sheet"}
            </Button>
          </div>
          <div className="aspect-[8.5/11] overflow-hidden rounded-xl border border-border bg-white">
            {preview ? <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: sheetSvg(preview) }} />
              : <p className="grid h-full place-items-center p-6 text-center text-muted-foreground">Your sheet preview appears here.</p>}
          </div>
        </div>

        {custom.length > 0 && (
          <div className="mt-8">
            <h3 className="font-display text-xl">Sheets you've added</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {custom.map((c) => (
                <li key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border p-2">
                  <img src={c.artUrl} alt="" className="size-14 rounded-lg bg-white object-contain p-1" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg">{c.label}</p>
                    <p className="text-sm text-muted-foreground">{ZONE_LABELS[c.zone]} · {MOTION_LABELS[c.motion]}</p>
                  </div>
                  <Button variant="outline" size="icon" className="size-12" aria-label={`Remove ${c.label}`} onClick={() => del.mutate(c.id)}><Trash2 /></Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
