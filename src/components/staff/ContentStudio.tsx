import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Archive, ArchiveRestore, Check, ImagePlus, Mountain, SlidersHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useCatalog } from "@/hooks/use-catalog";
import {
  ART_DATA_URL, MOTION_IDS, MOTION_LABELS, ZONE_IDS, ZONE_LABELS, customToDef, type MotionId, type ZoneId,
} from "@/lib/characters/registry";
import { sheetSvg } from "@/lib/characters/sheet";
import { THEMES } from "@/lib/themes";
import { addCustomCharacter, addCustomWorld, removeCustomCharacter, removeCustomWorld, setCharacterWorlds, setSheetArchived, setWorldArchived } from "@/lib/world.functions";
import { allowedInWorld } from "@/lib/world-rules";
import { CLASSIC_AREAS, worldAreasSchema, type WorldAreas } from "@/lib/world-areas";
import { EditWorldAreas, WorldAreaEditor } from "./WorldAreaEditor";

const MAX_ART_CHARS = 700_000;
const DEFAULT_MOTION: Record<ZoneId, MotionId> = { space: "rocket", sky: "bird", kingdom: "knight", ocean: "swim" };

/** Rasterize line art, trim empty margins, and center the ink so its longest side fills 85% of a square, like the built-in sheets. */
async function fileToArt(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error("read"));
    r.readAsDataURL(file);
  });
  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("decode")); img.src = raw; });
  let w = img.naturalWidth || 1200, h = img.naturalHeight || 1200;
  const up = Math.min(4, 1200 / Math.max(w, h));
  w = Math.max(1, Math.round(w * up)); h = Math.max(1, Math.round(h * up));
  const src = document.createElement("canvas");
  src.width = w; src.height = h;
  const sctx = src.getContext("2d")!;
  sctx.drawImage(img, 0, 0, w, h);
  const px = sctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const ink = px[i + 3]! > 40 && (px[i]! + px[i + 1]! + px[i + 2]!) < 600;
    if (ink) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const S = 900, fit = (S * 0.85) / Math.max(bw, bh);
  const dw = bw * fit, dh = bh * fit;
  const out = document.createElement("canvas");
  out.width = S; out.height = S;
  const octx = out.getContext("2d")!;
  octx.imageSmoothingQuality = "high";
  octx.drawImage(src, x0, y0, bw, bh, (S - dw) / 2, (S - dh) / 2, dw, dh);
  return out.toDataURL("image/png");
}

/** Shrink a background photo/painting to a TV-sized JPEG data URL. */
async function fileToBackdrop(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("decode")); img.src = url; });
    const scale = Math.min(1, 1920 / img.naturalWidth, 1200 / img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  } finally { URL.revokeObjectURL(url); }
}

export function ContentStudio({ pin, screenId, theme, onTheme, screenLabel }: { pin: string; screenId: string; theme: string; onTheme: (id: string) => void; screenLabel?: string | undefined }) {
  const qc = useQueryClient();
  const { characters, worlds, characterWorlds, archivedCharacters, archivedWorlds } = useCatalog(screenId, pin);
  const [worldTab, setWorldTab] = useState<"active" | "archived">("active");
  const archiveWorld = useServerFn(setWorldArchived);
  const worldArchive = useMutation({
    mutationFn: (v: { id: string; archived: boolean }) => archiveWorld({ data: { pin, ...v } }),
    onSuccess: (r, v) => {
      qc.setQueriesData<{ archivedWorlds: string[] }>({ queryKey: ["catalog", pin] }, (old) => old ? { ...old, archivedWorlds: r.archivedWorlds } : old);
      toast.success(v.archived ? "World archived." : "World restored."); void qc.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: () => toast.error("Couldn’t change this world."),
  });
  const [sheetTab, setSheetTab] = useState<"active" | "archived">("active");
  const archiveSheet = useServerFn(setSheetArchived);
  const archive = useMutation({
    mutationFn: (v: { characterId: string; archived: boolean }) => archiveSheet({ data: { pin, ...v } }),
    onSuccess: (_r, v) => { toast.success(v.archived ? "Sheet archived." : "Sheet restored."); void qc.invalidateQueries({ queryKey: ["catalog"] }); },
    onError: () => toast.error("Couldn’t change this sheet. Please try again."),
  });
  const sheets = characters.filter((c) => archivedCharacters.includes(c.id) === (sheetTab === "archived"));
  const addWorld = useServerFn(addCustomWorld);
  const removeWorld = useServerFn(removeCustomWorld);
  const setWorlds = useServerFn(setCharacterWorlds);
  const allWorlds = [...THEMES.map((t) => ({ id: t.id, label: t.label, emoji: t.emoji })), ...worlds.map((w) => ({ id: w.id, label: w.label, emoji: "🖼️" }))];
  const activeWorlds = allWorlds.filter((w) => !archivedWorlds.includes(w.id));
  const activeCharacters = characters.filter((c) => !archivedCharacters.includes(c.id));
  const [wLabel, setWLabel] = useState("");
  const [wBase, setWBase] = useState("storybook");
  const [wImage, setWImage] = useState<string | null>(null);
  const [wKey, setWKey] = useState(0);
  const [wAreas, setWAreas] = useState<WorldAreas>(structuredClone(CLASSIC_AREAS));
  const [editingWorld, setEditingWorld] = useState<string | null>(null);
  const editedWorld = worlds.find((w) => w.id === editingWorld && !archivedWorlds.includes(w.id));
  const createWorld = useMutation({
    mutationFn: () => addWorld({ data: { pin, label: wLabel.trim(), baseTheme: wBase, imageData: wImage ?? "", areas: wAreas } }),
    onSuccess: () => { toast.success("World added. Tap it above to show it on the TV."); setWLabel(""); setWImage(null); setWKey((k) => k + 1); void qc.invalidateQueries({ queryKey: ["catalog"] }); },
    onError: () => toast.error("Couldn't add that world. Please try a smaller picture."),
  });
  const delWorld = useMutation({
    mutationFn: (id: string) => removeWorld({ data: { pin, id } }),
    onSuccess: () => { toast.success("World removed."); void qc.invalidateQueries({ queryKey: ["catalog"] }); void qc.invalidateQueries({ queryKey: ["staff"] }); },
    onError: () => toast.error("Couldn't remove it. Please try again."),
  });
  const saveWorlds = useMutation({
    mutationFn: (v: { characterId: string; worlds: string[] }) => setWorlds({ data: { pin, ...v } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["catalog"] }),
    onError: () => toast.error("Couldn't save that change. Please try again."),
  });
  const toggleWorld = (characterId: string, worldId: string) => {
    const current = allWorlds.filter((w) => allowedInWorld(characterWorlds, characterId, w.id)).map((w) => w.id);
    const next = current.includes(worldId) ? current.filter((x) => x !== worldId) : [...current, worldId];
    if (next.length === 0) { toast.error("Each character needs at least one world."); return; }
    saveWorlds.mutate({ characterId, worlds: next.length === allWorlds.length ? [] : next });
  };
  const wLabelOk = /^[A-Za-z0-9][A-Za-z0-9 ']{1,27}$/.test(wLabel.trim());
  const onWorldFile = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { toast.error("Please choose a PNG, JPG or WebP picture."); return; }
    try {
      const data = await fileToBackdrop(file);
      if (data.length > 2_000_000) { toast.error("That picture is too detailed. Try a smaller one."); return; }
      setWImage(data);
      if (!wLabel) setWLabel(file.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9 ]+/g, " ").trim().slice(0, 28));
    } catch { toast.error("Couldn't read that picture."); }
  };
  const add = useServerFn(addCustomCharacter);
  const remove = useServerFn(removeCustomCharacter);
  const [label, setLabel] = useState("");
  const [zone, setZone] = useState<ZoneId>("kingdom");
  const [motion, setMotion] = useState<MotionId>("knight");
  const [size, setSize] = useState(12);
  const [art, setArt] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [newCharacterWorlds, setNewCharacterWorlds] = useState<string[]>([]);
  const chosenWorlds = newCharacterWorlds.filter((id) => activeWorlds.some((w) => w.id === id));

  const labelOk = /^[A-Za-z][A-Za-z ']{1,27}$/.test(label.trim());
  const preview = art ? customToDef({ id: "c-preview", label: label.trim() || "New character", zone, motion, size: size / 100, artData: art }) : null;

  const create = useMutation({
    mutationFn: () => add({ data: { pin, label: label.trim(), zone, motion, size: size / 100, artData: art ?? "", worlds: chosenWorlds } }),
    onSuccess: () => {
      toast.success("Added! It's on the Coloring Sheets page and in the scanner now.");
      setLabel(""); setArt(null); setFileKey((k) => k + 1); setNewCharacterWorlds([]);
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
        <h2 className="text-2xl font-bold">World theme{screenLabel ? ` — ${screenLabel}` : ""}</h2>
        <p className="mt-1 text-muted-foreground">Changes the scenery on the selected TV.</p>
        <p className="mt-1 text-sm text-muted-foreground">Archive worlds to hide them from the picker. TVs already using them keep their current scenery.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="World status">
          <Button className="min-h-12" variant={worldTab === "active" ? "default" : "outline"} aria-pressed={worldTab === "active"} onClick={() => setWorldTab("active")}>Active worlds</Button>
          <Button className="min-h-12" variant={worldTab === "archived" ? "default" : "outline"} aria-pressed={worldTab === "archived"} onClick={() => setWorldTab("archived")}>Archived worlds</Button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {THEMES.filter((t) => archivedWorlds.includes(t.id) === (worldTab === "archived")).map((t) => {
            const on = t.id === theme;
            return (
              <div key={t.id} className="grid">
              <button type="button" disabled={worldTab === "archived"} aria-pressed={on} onClick={() => !on && onTheme(t.id)}
                className={`relative flex min-h-28 flex-col overflow-hidden rounded-2xl border-4 text-left transition-transform ${on ? "border-secondary scale-[1.02]" : "border-transparent hover:border-primary"}`}
              >
                <span className="h-16 w-full" style={{ background: `linear-gradient(${t.c.space2}, ${t.c.skyTop} 35%, ${t.c.sky} 55%, ${t.c.grass} 56%, ${t.c.grass2} 72%, ${t.c.sea} 73%, ${t.c.seaDeep})` }} />
                <span className="flex items-center gap-2 bg-muted px-3 py-2 font-display text-lg">
                  <span aria-hidden>{t.emoji}</span><span className="min-w-0 truncate">{t.label}</span>
                  {on && <Check className="ml-auto size-5 shrink-0 text-secondary" />}
                </span>
              </button>
              <Button variant="outline" className="min-h-12" disabled={worldArchive.isPending} aria-label={`${worldTab === "archived" ? "Restore" : "Archive"} world ${t.label}`} onClick={() => worldArchive.mutate({ id: t.id, archived: worldTab !== "archived" })}>{worldTab === "archived" ? <ArchiveRestore /> : <Archive />}{worldTab === "archived" ? "Restore" : "Archive"}</Button>
              </div>
            );
          })}
          {worlds.filter((w) => archivedWorlds.includes(w.id) === (worldTab === "archived")).map((w) => {
            const on = w.id === theme;
            return (
              <div key={w.id} className={`relative flex min-h-28 flex-col overflow-hidden rounded-2xl border-4 ${on ? "border-secondary" : "border-transparent hover:border-primary"}`}>
                <button type="button" disabled={worldTab === "archived"} aria-pressed={on} onClick={() => !on && onTheme(w.id)} className="flex flex-1 flex-col text-left">
                  <span className="grid h-16 w-full place-items-center bg-primary/10 text-primary"><Mountain /></span>
                  <span className="flex items-center gap-2 bg-muted px-3 py-2 font-display text-lg">
                    <span className="min-w-0 truncate">{w.label}</span>
                    {on && <Check className="ml-auto size-5 shrink-0 text-secondary" />}
                  </span>
                </button>
                <Button variant="outline" size="icon" className="absolute right-1 top-1 size-12 bg-card" aria-label={`Remove ${w.label}`} onClick={() => delWorld.mutate(w.id)}><Trash2 /></Button>
                <Button variant="outline" className="min-h-12" disabled={worldArchive.isPending} aria-label={`${worldTab === "archived" ? "Restore" : "Archive"} world ${w.label}`} onClick={() => worldArchive.mutate({ id: w.id, archived: worldTab !== "archived" })}>{worldTab === "archived" ? <ArchiveRestore /> : <Archive />}{worldTab === "archived" ? "Restore" : "Archive"}</Button>
                {worldTab === "active" && <Button variant="outline" className="min-h-12 rounded-none" onClick={() => setEditingWorld(w.id)}><SlidersHorizontal /> Edit areas</Button>}
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-border p-4">
          <h3 className="font-display text-xl">Add your own background world</h3>
          <p className="text-sm text-muted-foreground">Upload a wide landscape painting or photo.</p>
          <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
            <div className="grid content-start gap-3">
              <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-primary/5 p-3 font-display text-lg text-primary">
                <ImagePlus /> {wImage ? "Choose a different picture" : "Choose background picture"}
                <input key={wKey} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => void onWorldFile(e.target.files?.[0])} />
              </label>
              <label className="grid gap-1">
                <span className="font-display text-lg">World name</span>
                <Input value={wLabel} onChange={(e) => setWLabel(e.target.value)} maxLength={28} placeholder="Winter Wonderland" className="h-12 text-lg" />
              </label>
              <div className="grid gap-1">
                <span className="font-display text-lg">Borrow effects from</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {THEMES.map((t) => (
                    <Button key={t.id} type="button" variant={wBase === t.id ? "default" : "outline"} className="min-h-12" onClick={() => setWBase(t.id)}>{t.emoji} {t.label}</Button>
                  ))}
                </div>
              </div>
            </div>
            <div className="aspect-video overflow-hidden rounded-xl border border-border bg-muted">
              {wImage ? <img src={wImage} alt="Background preview" className="h-full w-full object-cover" />
                : <p className="grid h-full place-items-center p-4 text-center text-sm text-muted-foreground">Preview appears here.</p>}
            </div>
          </div>
          <div className="mt-5">
            <h3 className="mb-3 font-display text-xl">World areas</h3>
            <WorldAreaEditor image={wImage} value={wAreas} onChange={setWAreas} />
            <Button size="lg" className="mt-5 min-h-14 text-lg" disabled={!wImage || !wLabelOk || createWorld.isPending || !worldAreasSchema.safeParse(wAreas).success} onClick={() => createWorld.mutate()}>{createWorld.isPending ? "Adding…" : "Add world"}</Button>
          </div>
        </div>
      </section>

      {editedWorld && <EditWorldAreas key={editedWorld.id} pin={pin} world={editedWorld} onClose={() => setEditingWorld(null)} />}

      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <h2 className="text-2xl font-bold">Which characters appear in each world</h2>
        <p className="mt-1 text-muted-foreground">Turn a world off for a character to hide it from the TV, the scanner and the coloring sheets while that world is showing.</p>
        <p className="mt-1 text-sm text-muted-foreground">Archived sheets and worlds are hidden here. Restore them to bring back their saved settings.</p>
        <div className="mt-4 grid gap-3">
          {activeCharacters.map((c) => (
            <div key={c.id} className="grid gap-2 rounded-2xl border border-border p-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-center">
              <p className="truncate font-display text-lg">{c.emoji} {c.label}</p>
              <div className="flex flex-wrap gap-2">
                {activeWorlds.map((w) => {
                  const on = allowedInWorld(characterWorlds, c.id, w.id);
                  return (
                    <Button key={w.id} type="button" size="sm" variant={on ? "secondary" : "outline"} aria-pressed={on} className="min-h-12"
                      disabled={saveWorlds.isPending} onClick={() => toggleWorld(c.id, w.id)}>
                      {on && <Check />} {w.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}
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
            <fieldset className="grid gap-2" disabled={create.isPending}>
              <legend className="font-display text-lg">Which worlds can this character appear in?</legend>
              <p className="text-sm text-muted-foreground">Choose at least one active world. You can change these choices later. Its area must also be enabled in that world.</p>
              <div className="flex flex-wrap gap-2">
                {activeWorlds.map((w) => <label key={w.id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-border px-3">
                  <input type="checkbox" checked={chosenWorlds.includes(w.id)} onChange={(e) => setNewCharacterWorlds((ids) => e.target.checked ? [...ids, w.id] : ids.filter((id) => id !== w.id))} />
                  {w.label}
                </label>)}
              </div>
              {activeWorlds.length === 0 && <p className="text-sm text-muted-foreground">Restore or add a world before adding a character.</p>}
            </fieldset>
            <Button size="lg" className="min-h-14 text-lg" disabled={!art || !labelOk || chosenWorlds.length === 0 || create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? "Adding…" : "Add sheet"}
            </Button>
          </div>
          <div className="aspect-[8.5/11] overflow-hidden rounded-xl border border-border bg-white">
            {preview ? <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: sheetSvg(preview) }} />
              : <p className="grid h-full place-items-center p-6 text-center text-muted-foreground">Your sheet preview appears here.</p>}
          </div>
        </div>

        {characters.length > 0 && (
          <div className="mt-8">
            <h3 className="font-display text-xl">Coloring sheets</h3>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Coloring sheet status">
              <Button variant={sheetTab === "active" ? "default" : "outline"} className="min-h-12" aria-pressed={sheetTab === "active"} onClick={() => setSheetTab("active")}>Active sheets</Button>
              <Button variant={sheetTab === "archived" ? "default" : "outline"} className="min-h-12" aria-pressed={sheetTab === "archived"} onClick={() => setSheetTab("archived")}><Archive /> Archived sheets</Button>
            </div>
            {sheets.length === 0 && <p className="mt-3 text-muted-foreground">{sheetTab === "archived" ? "No archived sheets." : "No active sheets."}</p>}
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sheets.map((c) => (
                <li key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border p-2">
                  {c.artUrl ? <img src={c.artUrl} alt="" className="size-14 rounded-lg bg-card object-contain p-1" /> : <span className="grid size-14 place-items-center text-3xl" aria-hidden>{c.emoji}</span>}
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg">{c.label}</p>
                    <p className="text-sm text-muted-foreground">{ZONE_LABELS[c.zone]} · {MOTION_LABELS[c.motion]}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="icon" className="size-12" disabled={archive.isPending} title={`${sheetTab === "archived" ? "Restore" : "Archive"} ${c.label}`} aria-label={`${sheetTab === "archived" ? "Restore" : "Archive"} ${c.label}`} onClick={() => archive.mutate({ characterId: c.id, archived: sheetTab !== "archived" })}>{sheetTab === "archived" ? <ArchiveRestore /> : <Archive />}</Button>
                    {c.custom && <Button variant="outline" size="icon" className="size-12" title={`Remove ${c.label}`} aria-label={`Remove ${c.label}`} onClick={() => del.mutate(c.id)}><Trash2 /></Button>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
