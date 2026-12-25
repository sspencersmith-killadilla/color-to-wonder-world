import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Camera, ImageUp, RotateCw, ArrowLeft, ArrowRight, Rocket, RefreshCw } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { Confetti } from "@/components/site/Confetti";
import { CornerCropper } from "@/components/scan/CornerCropper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { demoSvg, type CharacterDef } from "@/lib/characters/registry";
import { useCatalog } from "@/hooks/use-catalog";
import { FRAME, FRAME_INSET, frameSvg } from "@/lib/characters/sheet";
import { crop, expandQuad, insetCrop, makeCutout, normalizeLighting, warpQuad, type Pt, type Px } from "@/lib/image-processing";
import { cornerMarks, crossCharacterMismatch, paperShare, scoreCatalog, sheetDoubt, type OutlineMatch } from "@/lib/outline-match";
import { svgToCanvas } from "@/lib/svg-raster";
import { checkName, NAME_MAX } from "@/lib/name-filter";
import { canvasToBase64Png } from "@/lib/svg-raster";
import { submitScan } from "@/lib/world.functions";
import { scanSearch } from "@/lib/sheet-links";

export const Route = createFileRoute("/scan")({
  validateSearch: scanSearch,
  head: () => ({
    meta: [
      { title: "Scan Your Drawing — StoryWorld Live" },
      { name: "description", content: "Scan your colored sheet and launch your character into the live world." },
      { property: "og:title", content: "Scan Your Drawing — StoryWorld Live" },
      { property: "og:description", content: "Snap your colored sheet and send it to the big screen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ScanPage,
});

const OUT_W = 560;
const OUT_H = Math.round((OUT_W * FRAME.h) / FRAME.w);
const MATCH_W = 280;
const MATCH_H = Math.round((MATCH_W * FRAME.h) / FRAME.w);
// Extra room straightened around the dragged corners, so the printed corner
// brackets are still in view when a dot lands a little inside them.
const MATCH_MARGIN = 0.05;
const MARGIN_X = Math.round(MATCH_W * MATCH_MARGIN);
const MARGIN_Y = Math.round(MATCH_H * MATCH_MARGIN);
const DEFAULT_CORNERS: Pt[] = [{ x: 0.08, y: 0.08 }, { x: 0.92, y: 0.08 }, { x: 0.92, y: 0.92 }, { x: 0.08, y: 0.92 }];
const RESET_SECONDS = 20;
const PREVIEW_DELAY_MS = 60;
const MATCH_DELAY_MS = 250;

type Step = 1 | 2 | 3 | 4;

function loadToCanvas(file: File): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

function rotate90(src: HTMLCanvasElement) {
  const c = document.createElement("canvas");
  c.width = src.height; c.height = src.width;
  const g = c.getContext("2d")!;
  g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(src, 0, 0);
  return c;
}

function toPx(c: HTMLCanvasElement): Px {
  const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
  return { data: d.data, width: d.width, height: d.height };
}

function BigStep({ n, label, active }: { n: number; label: string; active: boolean }) {
  return (
    <li className={`flex items-center gap-2 rounded-full px-4 py-2 font-display text-lg ${active ? "bg-secondary text-secondary-foreground" : "bg-card text-muted-foreground"}`}>
      <span className="flex size-7 items-center justify-center rounded-full bg-card/30 font-bold">{n}</span>
      <span className="hidden sm:inline">{label}</span>
    </li>
  );
}

// Memoized so tapping one character redraws only the two tiles whose selection changed.
// Staff-uploaded art is a plain image: the browser decodes it once instead of re-parsing
// a large inline picture on every tap.
const CharacterTile = memo(function CharacterTile({ def, selected, onPick }: { def: CharacterDef; selected: boolean; onPick: (id: string) => void }) {
  const art = useMemo(() => (def.artUrl ? null : { __html: demoSvg(def, 0, 80) }), [def]);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onPick(def.id)}
      className={`flex min-h-36 flex-col items-center justify-center gap-1 rounded-2xl border-4 p-2 transition-[border-color,background-color,scale] ${selected ? "scale-[1.03] border-secondary bg-secondary/10" : "border-border bg-muted hover:border-primary"}`}
    >
      {art
        ? <span className="size-20" dangerouslySetInnerHTML={art} />
        : <img src={def.artUrl} alt="" width={80} height={80} decoding="async" className="size-20 object-contain" />}
      <span className="font-display text-base font-semibold">{def.label}</span>
    </button>
  );
});

function ScanPage() {
  const [step, setStep] = useState<Step>(1);
  const [characterId, setCharacterId] = useState<string | null>(null);
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [corners, setCorners] = useState<Pt[]>(DEFAULT_CORNERS);
  const [cleanup, setCleanup] = useState(50);
  const [vibrancy, setVibrancy] = useState(35);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [result, setResult] = useState<{ approved: boolean; id: string } | null>(null);
  const [keepQr, setKeepQr] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(RESET_SECONDS);
  const [hasCut, setHasCut] = useState(false);
  const [outline, setOutline] = useState<OutlineMatch | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const straight = useRef<Px | null>(null);
  const cutout = useRef<HTMLCanvasElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const submit = useServerFn(submitScan);
  const { screen, character } = Route.useSearch();
  const { available, characters: allCharacters, query: catalogQuery } = useCatalog(screen);
  const characters = catalogQuery.isSuccess ? available : [];
  const outlineReferences = useRef(new Map<string, { svg: string; pixels: Px }>());
  const appliedSheet = useRef(false);
  useEffect(() => {
    if (appliedSheet.current || !catalogQuery.isSuccess) return;
    appliedSheet.current = true;
    if (character && characters.some((c) => c.id === character)) setCharacterId(character);
  }, [character, characters, catalogQuery.isSuccess]);
  const def = characterId ? characters.find((c) => c.id === characterId) : undefined;
  // Read the photo's pixels once per photo, not on every dot or slider movement.
  const sourcePx = useMemo(() => (source ? toPx(source) : null), [source]);
  const nameCheck = checkName(name);

  const reset = useCallback(() => {
    setStep(1); setCharacterId(null); setSource(null); setCorners(DEFAULT_CORNERS);
    setCleanup(50); setVibrancy(35); setName(""); setStatus("idle"); setResult(null); setKeepQr(null);
    straight.current = null; cutout.current = null; setHasCut(false); setOutline(null); setCountdown(RESET_SECONDS);
  }, []);

  // after launch, return to step 1 and clear everything from memory
  useEffect(() => {
    if (step !== 4) return;
    setCountdown(RESET_SECONDS);
    const iv = setInterval(() => setCountdown((c) => c - 1), 1000);
    const to = setTimeout(reset, RESET_SECONDS * 1000);
  return () => { clearInterval(iv); clearTimeout(to); };
  }, [step, reset]);

  const onFile = async (file: File | undefined) => {
    if (!file || !def) return;
    setLoadError(null);
    try {
      setSource(await loadToCanvas(file));
      setCorners(DEFAULT_CORNERS);
      setStep(2);
    } catch {
      setLoadError("That photo didn't open. Please try again.");
    }
  };

  // live preview of the clean-up whenever the crop or sliders change
  useEffect(() => {
    if (step !== 2 || !source || !sourcePx) return;
    // Runs after the touch has been painted, once movement pauses, so the heavy
    // clean-up never delays the screen's response to a tap or drag.
    const id = setTimeout(() => {
      const quad = corners.map((p) => ({ x: p.x * source.width, y: p.y * source.height }));
      straight.current = warpQuad(sourcePx, quad, OUT_W, OUT_H);
      const cut = makeCutout(straight.current, FRAME_INSET, cleanup, vibrancy);
      const c = document.createElement("canvas");
      if (cut) {
        c.width = cut.width; c.height = cut.height;
        c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(cut.data), cut.width, cut.height), 0, 0);
        cutout.current = c; setHasCut(true);
      } else { cutout.current = null; setHasCut(false); }
      const pv = previewRef.current;
      if (pv) {
        pv.width = 360; pv.height = 360;
        const g = pv.getContext("2d")!; g.clearRect(0, 0, 360, 360);
        if (cut) { const k = Math.min(330 / c.width, 330 / c.height); g.drawImage(c, (360 - c.width * k) / 2, (360 - c.height * k) / 2, c.width * k, c.height * k); }
      }
    }, PREVIEW_DELAY_MS);
    return () => clearTimeout(id);
  }, [step, source, sourcePx, corners, cleanup, vibrancy]);

  // Compare the actual straightened photo with the selected sheet on this device.
  // No camera photo or reference image is sent to the server.
  useEffect(() => {
    if (step !== 2 || !source || !sourcePx || !def || !catalogQuery.isSuccess) return;
    let cancelled = false;
    setOutline(null);
    const id = setTimeout(() => {
      void (async () => {
        try {
          const quad = corners.map((p) => ({ x: p.x * source.width, y: p.y * source.height }));
          const wide = warpQuad(sourcePx, expandQuad(quad, MATCH_MARGIN), MATCH_W + 2 * MARGIN_X, MATCH_H + 2 * MARGIN_Y);
          const photo = crop(wide, MARGIN_X, MARGIN_Y, MATCH_W, MATCH_H);
          const references: { id: string; pixels: Px }[] = [];
          for (const candidate of allCharacters) {
            if (cancelled) return;
            const svg = frameSvg(candidate);
            let cached = outlineReferences.current.get(candidate.id);
            if (!cached || cached.svg !== svg) {
              const canvas = await svgToCanvas(svg, MATCH_W, MATCH_H, "#fff");
              cached = { svg, pixels: insetCrop(toPx(canvas), FRAME_INSET) };
              outlineReferences.current.set(candidate.id, cached);
            }
            references.push({ id: candidate.id, pixels: cached.pixels });
          }
          if (cancelled) return;
          const inner = insetCrop(photo, FRAME_INSET);
          const result = scoreCatalog(normalizeLighting(inner), def.id, references);
          // An ordinary camera photo can overlap enough lines to pass the score, so also
          // ask whether this looks like the printed sheet at all.
          const checked = { ...result, paper: paperShare(inner), corners: cornerMarks(normalizeLighting(wide)) };
          if (!cancelled) setOutline({ ...checked, matched: result.matched && !sheetDoubt(checked, result.score) });
        } catch {
          // If a reference cannot be rasterized, fail safe to staff review.
          if (!cancelled) setOutline({ score: 0, matched: false });
        }
      })();
    }, MATCH_DELAY_MS);
    return () => { cancelled = true; clearTimeout(id); };
  }, [step, source, sourcePx, corners, def, allCharacters, catalogQuery.isSuccess]);

  const launch = async () => {
    if (!cutout.current || !def || !nameCheck.ok || !outline) return;
    setStatus("sending");
    try {
      const r = await submit({ data: { characterId: def.id, firstName: nameCheck.name ?? "", pngBase64: canvasToBase64Png(cutout.current), screenId: screen, outlineScore: outline.score, ...(character && character === def.id ? { viaQr: true } : {}),
        ...(outline.bestCharacterId && outline.bestScore !== undefined ? { bestCharacterId: outline.bestCharacterId, bestOutlineScore: outline.bestScore } : {}),
        ...(outline.paper !== undefined && outline.corners !== undefined
          ? { sheetCheck: { paper: outline.paper, corners: outline.corners, ...(outline.standout !== undefined ? { standout: outline.standout } : {}) } } : {}),
      } });
      setResult(r); setStatus("idle"); setStep(4);
      void QRCode.toDataURL(`${window.location.origin}/keepsake/${r.id}`, { margin: 1, width: 360, color: { dark: "#24324a", light: "#ffffff" } }).then(setKeepQr).catch(() => {});
      setSource(null); straight.current = null;
    } catch {
      setStatus("error"); // keep the cutout so they can retry
    }
  };

  if (catalogQuery.isError) return <PageShell title="Scan your drawing"><h1 className="text-3xl font-bold">This screen is unavailable</h1><p className="mt-3 text-lg">Please ask library staff for an active screen before scanning your drawing.</p><Button className="mt-4 min-h-12" onClick={() => void catalogQuery.refetch()}>Try again</Button></PageShell>;

  return (
    <PageShell title="Scanner">
      <ol className="mb-6 flex flex-wrap gap-2" aria-label="Steps">
        <BigStep n={1} label="Pick & Capture" active={step === 1} />
        <BigStep n={2} label="Line Up & Clean Up" active={step === 2} />
        <BigStep n={3} label="Name & Launch" active={step >= 3} />
      </ol>

      {step === 1 && (
        <section className="rounded-[2rem] bg-card p-6 shadow-pop sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Which character did you color?</h1>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {characters.map((c) => <CharacterTile key={c.id} def={c} selected={characterId === c.id} onPick={setCharacterId} />)}
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <label className={`flex min-h-20 cursor-pointer items-center justify-center gap-3 rounded-2xl bg-secondary px-6 font-display text-2xl font-semibold text-secondary-foreground shadow-pop ${!def ? "pointer-events-none opacity-40" : ""}`}>
              <Camera className="size-8" /> Take a Photo
              <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={!def} onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
            <label className={`flex min-h-20 cursor-pointer items-center justify-center gap-3 rounded-2xl border-4 border-primary bg-card px-6 font-display text-2xl font-semibold text-primary ${!def ? "pointer-events-none opacity-40" : ""}`}>
              <ImageUp className="size-8" /> Upload a Photo
              <input type="file" accept="image/*" className="sr-only" disabled={!def} onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
          </div>
          {!characterId && <p className="mt-3 text-center text-muted-foreground">Tap your character first.</p>}
          {loadError && <p role="alert" className="mt-3 text-center font-semibold text-destructive">{loadError}</p>}
          <p className="mt-8 rounded-2xl bg-sky-wash p-4 text-center text-base text-foreground">
            🔒 Your drawing and first name appear on the screen in the children's area today and are deleted tonight.
          </p>
        </section>
      )}

      {step === 2 && source && (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="rounded-[2rem] bg-card p-5 shadow-pop">
            <h1 className="text-2xl font-bold sm:text-3xl">Drag the dots to the 4 black corners</h1>
            <div className="mt-4"><CornerCropper source={source} corners={corners} onChange={setCorners} /></div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button size="lg" variant="outline" className="min-h-14 text-lg" onClick={() => { setSource(rotate90(source)); setCorners(DEFAULT_CORNERS); }}>
                <RotateCw /> Rotate 90°
              </Button>
              <Button size="lg" variant="ghost" className="min-h-14 text-lg" onClick={() => setCorners(DEFAULT_CORNERS)}>Reset dots</Button>
            </div>
          </div>
          <div className="flex flex-col gap-5 rounded-[2rem] bg-card p-5 shadow-pop">
            <h2 className="text-2xl font-bold">Preview</h2>
            <div className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl" style={{ background: "linear-gradient(var(--world-sky-top), var(--world-sky))" }}>
              <canvas ref={previewRef} className="h-full w-full" aria-label="Your cleaned-up character" />
            </div>
            <label className="grid gap-3">
              <span className="font-display text-xl">Paper Cleanup</span>
              <Slider value={[cleanup]} min={0} max={100} step={1} onValueChange={(v) => setCleanup(v[0] ?? 50)} aria-label="Paper Cleanup" />
            </label>
            <label className="grid gap-3">
              <span className="font-display text-xl">Color Vibrancy</span>
              <Slider value={[vibrancy]} min={0} max={100} step={1} onValueChange={(v) => setVibrancy(v[0] ?? 35)} aria-label="Color Vibrancy" />
            </label>
            {!hasCut && <p className="text-center font-semibold text-destructive">We can't see your drawing yet — try lowering Paper Cleanup or moving the dots.</p>}
            {!outline && <p role="status" className="text-center text-muted-foreground">Checking the sheet outline…</p>}
            {outline && (
              <p role="status" className={`rounded-2xl p-3 text-center font-semibold ${outline.matched ? "bg-success/15 text-foreground" : "bg-accent/50 text-accent-foreground"}`}>
                {outline.matched
                  ? "Outline matched — this looks like the selected sheet."
                  : def && crossCharacterMismatch(def.id, outline.score, outline.bestCharacterId, outline.bestScore)
                    ? `This looks more like ${allCharacters.find((c) => c.id === outline.bestCharacterId)?.label ?? "another character"} than ${def?.label ?? "the selected sheet"}. A grown-up will check it first.`
                    : `This doesn't clearly match the ${def?.label ?? "selected"} sheet. You can still launch it; a grown-up will check it first.`}
              </p>
            )}
            <div className="mt-auto grid grid-cols-2 gap-3">
              <Button size="lg" variant="outline" className="min-h-16 text-lg" onClick={() => { setSource(null); setStep(1); }}><ArrowLeft /> Back</Button>
              <Button size="lg" className="min-h-16 text-lg" disabled={!hasCut || !outline} onClick={() => setStep(3)}>Looks good <ArrowRight /></Button>
            </div>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="mx-auto max-w-xl rounded-[2rem] bg-card p-6 text-center shadow-pop sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">What's your first name?</h1>
          <p className="mt-1 text-muted-foreground">Optional — leave it blank if you like.</p>
          <Input
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            placeholder="First name"
            aria-label="First name"
            autoComplete="off"
            className="mt-5 h-16 rounded-2xl text-center font-display text-3xl"
          />
          {!nameCheck.ok && <p role="alert" className="mt-2 font-semibold text-destructive">{nameCheck.reason}</p>}
          {outline && !outline.matched && (
            <p className="mt-4 rounded-2xl bg-accent/50 p-3 font-semibold text-accent-foreground">A grown-up will check this drawing before it appears on the TV.</p>
          )}
          {status === "error" && (
            <p role="alert" className="mt-4 rounded-2xl bg-accent/40 p-3 font-semibold">
              Hmm, we couldn't reach the big screen. Your character is safe here — tap Launch to try again!
            </p>
          )}
          <Button
            size="lg"
            className="mt-6 min-h-20 w-full rounded-2xl bg-secondary font-display text-2xl text-secondary-foreground hover:bg-secondary/90"
            disabled={!nameCheck.ok || status === "sending" || !hasCut}
            onClick={() => void launch()}
          >
            {status === "sending" ? <RefreshCw className="animate-spin" /> : <Rocket className="size-7" />} Launch into the World!
          </Button>
          <Button variant="ghost" size="lg" className="mt-3 min-h-12" onClick={() => setStep(2)}><ArrowLeft /> Back</Button>
        </section>
      )}

      {step === 4 && (
        <section className="mx-auto max-w-xl rounded-[2rem] bg-card p-8 text-center shadow-pop">
          <Confetti />
          <div aria-hidden className="text-7xl">{result?.approved ? "🚀" : "🌟"}</div>
          <h1 className="mt-3 text-4xl font-bold">{result?.approved ? "Your character is on its way!" : "A grown-up will add it soon!"}</h1>
          <p className="mt-2 text-lg text-muted-foreground">Look for it on the big screen.</p>
          {keepQr && (
            <div className="mx-auto mt-5 flex max-w-sm flex-col items-center gap-2 rounded-2xl bg-sky-wash p-4">
              <img src={keepQr} alt="QR code to save this character to a phone" className="size-44 rounded-xl bg-card p-2" />
              <p className="font-display text-lg">Grown-ups: scan to save it to your phone</p>
              <p className="text-sm text-muted-foreground">The link works until tonight's cleanup.</p>
            </div>
          )}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Button size="lg" className="min-h-14 text-lg" onClick={reset}>Scan another</Button>
            <Button size="lg" variant="outline" className="min-h-14 text-lg" asChild><Link to="/world">Watch the world</Link></Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Starting over in {Math.max(0, countdown)}s</p>
        </section>
      )}
    </PageShell>
  );
}
