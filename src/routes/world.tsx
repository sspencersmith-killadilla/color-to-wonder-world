import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Maximize } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { WorldEngine } from "@/components/world/engine";
import { unlockAudio } from "@/components/world/sound";
import { CHARACTERS, SAMPLE_CAST, demoSvg } from "@/lib/characters/registry";
import { useCatalog } from "@/hooks/use-catalog";
import { svgToCanvas } from "@/lib/svg-raster";
import { getWorld, getWorldImage } from "@/lib/world.functions";
import { allowedInWorld, charactersOnScreen } from "@/lib/world-rules";
import { characterArea } from "@/lib/world-areas";

export const Route = createFileRoute("/world")({
  head: () => ({
    meta: [
      { title: "Live World — StoryWorld Live" },
      { name: "description", content: "The shared animated world where scanned drawings come to life." },
      { property: "og:title", content: "Live World — StoryWorld Live" },
      { property: "og:description", content: "Watch everyone's characters swim, fly and march together." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { screen?: string } => (typeof s["screen"] === "string" ? { screen: s["screen"] } : {}),
  component: WorldPage,
});

const WORLD_KEY = ["world"] as const;
const CORNERS = ["bottom-3 right-3", "bottom-3 left-3", "top-3 right-3", "top-3 left-3"];

function WorldPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<WorldEngine | null>(null);
  const known = useRef(new Map<string, string | null>());
  const firstLoad = useRef(true);
  const [started, setStarted] = useState(false);
  const [online, setOnline] = useState(true);
  const [qr, setQr] = useState<string | null>(null);
  const [corner, setCorner] = useState(0);
  const [tick, setTick] = useState(0);
  const queryClient = useQueryClient();
  const { screen } = Route.useSearch();
  const catalog = useCatalog(screen);
  const fetchWorld = useServerFn(getWorld);
  const world = useQuery({
    queryKey: [...WORLD_KEY, screen ?? "main"], queryFn: () => fetchWorld({ data: { screen } }), refetchInterval: 60_000, retry: true,
    retryDelay: (n) => Math.min(30_000, 1000 * 2 ** n), refetchOnWindowFocus: false,
  });

  // engine + sample cast
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const engine = new WorldEngine(canvas);
    engineRef.current = engine;
    engine.start();
    const onResize = () => engine.resize();
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); engine.stop(); engineRef.current = null; };
  }, []);

  // theme: built-in, or a staff-uploaded picture that borrows a built-in's effects
  const theme = world.data?.theme;
  const custom = catalog.worlds.find((w) => w.id === theme);
  const areas = custom?.areas ?? null;
  const areasKey = JSON.stringify(areas);
  useEffect(() => { engineRef.current?.setAreas(areas); }, [areasKey]);
  const fetchImage = useServerFn(getWorldImage);
  useEffect(() => {
    const engine = engineRef.current; if (!engine || !theme) return;
    if (!theme.startsWith("w-")) { engine.setBackdrop(null); engine.setTheme(theme); return; }
    if (!custom) return;
    engine.setTheme(custom.baseTheme);
    let cancelled = false;
    void fetchImage({ data: { id: custom.id } }).then(({ image }) => {
      if (cancelled || !image) return;
      const img = new Image();
      img.onload = () => { if (!cancelled) engineRef.current?.setBackdrop(img); };
      img.src = image;
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [theme, custom?.id, custom?.baseTheme, fetchImage]);

  // which characters belong in this world
  const cw = catalog.characterWorlds;
  const allowed = (id: string) => {
    const def = catalog.characters.find((c) => c.id === id);
    return !!def && (!theme || allowedInWorld(cw, id, theme)) && characterArea(def, areas) !== null;
  };
  const showSamples = world.data?.showSamples ?? true;
  const allowedKey = theme ? String(showSamples) + "|" + CHARACTERS.filter((c) => allowed(c.id)).map((c) => c.id).join(",") + "|" + JSON.stringify(cw) + "|" + areasKey : "";

  // sample cast (only characters allowed in this world)
  useEffect(() => {
    const engine = engineRef.current; if (!engine || !world.data || catalog.query.isPending) return;
    let cancelled = false;
    SAMPLE_CAST.forEach((_, i) => engine.remove(`sample-${i}`));
    void (async () => {
      if (!showSamples) return;
      for (const [i, s] of SAMPLE_CAST.entries()) {
        const def = CHARACTERS.find((c) => c.id === s.characterId); if (!def || !allowed(def.id)) continue;
        const img = await svgToCanvas(demoSvg(def, s.variant, 360), 360, 360);
        if (!cancelled) engine.add({ id: `sample-${i}`, def, name: s.name, img, isSample: true, arrive: false });
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowedKey, !!world.data, catalog.query.isPending]);

  // sync engine with approved characters
  useEffect(() => {
    const engine = engineRef.current; const data = world.data;
    if (!engine || !data || catalog.query.isPending) return;
    engine.soundOn = data.soundOn;
    const visible = charactersOnScreen(data.characters.filter((c) => allowed(c.characterId)), {
      minutes: data.characterMinutes, zoneLimit: data.zoneLimit,
      zoneOf: (c) => { const def = catalog.characters.find((d) => d.id === c.characterId); return def ? characterArea(def, areas) ?? undefined : undefined; },
    });
    const ids = new Set(visible.map((c) => c.id));
    for (const id of engine.patronIds()) if (!ids.has(id)) { engine.remove(id); known.current.delete(id); }
    for (const id of [...known.current.keys()]) if (!ids.has(id)) known.current.delete(id);
    const arrive = !firstLoad.current;
    firstLoad.current = false;
    for (const c of visible) {
      if (known.current.has(c.id)) {
        if (known.current.get(c.id) !== c.name) { engine.setName(c.id, c.name); known.current.set(c.id, c.name); }
        continue;
      }
      const def = catalog.characters.find((d) => d.id === c.characterId);
      if (!def) continue;
      known.current.set(c.id, c.name);
      const img = new Image();
      img.onload = () => {
        if (known.current.has(c.id)) engineRef.current?.add({ id: c.id, def, name: c.name, img, isSample: false, arrive });
        else img.src = "";
      };
      img.onerror = () => known.current.delete(c.id);
      img.src = c.url;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world.data, catalog.characters, catalog.query.isPending, allowedKey, tick]);

  // characters leave after the staff-set time limit
  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 10_000);
    return () => clearInterval(iv);
  }, []);

  // realtime doorbell: any change → refetch; reconnects catch up automatically
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let subscribedOnce = false;
    const refetch = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { void queryClient.invalidateQueries({ queryKey: WORLD_KEY }); void queryClient.invalidateQueries({ queryKey: ["catalog"] }); }, 400);
    };
    const channel = supabase.channel("world")
      .on("broadcast", { event: "changed" }, refetch)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") { setOnline(true); if (subscribedOnce) refetch(); subscribedOnce = true; }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setOnline(false);
      });
    const onOnline = () => refetch();
    window.addEventListener("online", onOnline);
    return () => { clearTimeout(timer); window.removeEventListener("online", onOnline); void supabase.removeChannel(channel); };
  }, [queryClient]);

  // QR code to /scan; move it between corners to avoid burn-in
  useEffect(() => {
    void QRCode.toDataURL(`${window.location.origin}/scan${screen ? `?screen=${encodeURIComponent(screen)}` : ""}`, { margin: 1, width: 220, color: { dark: "#24324a", light: "#ffffff" } }).then(setQr);
    const iv = setInterval(() => setCorner((c) => (c + 1) % CORNERS.length), 20 * 60_000);
    return () => clearInterval(iv);
  }, [screen]);

  // nightly reload at the configured local time
  const reloadTime = world.data?.reloadTime ?? "03:00";
  useEffect(() => {
    const startedAt = Date.now();
    const iv = setInterval(() => {
      const d = new Date();
      const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      if (hm === reloadTime && Date.now() - startedAt > 5 * 60_000) window.location.reload();
    }, 30_000);
    return () => clearInterval(iv);
  }, [reloadTime]);

  // keep the screen awake once started
  useEffect(() => {
    if (!started) return;
    let lock: WakeLockSentinel | null = null;
    const acquire = async () => { try { lock = await navigator.wakeLock?.request("screen"); } catch { /* not supported */ } };
    void acquire();
    const onVis = () => { if (document.visibilityState === "visible") void acquire(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); void lock?.release(); };
  }, [started]);

  const start = async () => {
    unlockAudio();
    try { await document.documentElement.requestFullscreen(); } catch { /* ignore */ }
    setStarted(true);
  };

  const healthy = online && !world.isError;
  return (
    <div className="fixed inset-0 overflow-hidden bg-foreground">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        onPointerDown={(e) => engineRef.current?.tap(e.clientX, e.clientY)}
        aria-label="Live animated world"
      />
      {qr && (
        <div className={`absolute ${CORNERS[corner]} flex items-center gap-2 rounded-2xl bg-card/85 p-2 pr-3 shadow-lg transition-all duration-1000`}>
          <img src={qr} alt="Scan to add your drawing" className="size-20 rounded-lg" />
          <span className="max-w-24 font-display text-sm leading-tight text-foreground">Scan to add your drawing!</span>
        </div>
      )}
      <span
        role="status"
        aria-label={healthy ? "Connected" : "Reconnecting"}
        className={`absolute right-1.5 top-1.5 size-2 rounded-full ${healthy ? "bg-success/60" : "bg-accent"}`}
      />
      {!started && (
        <div className="absolute inset-0 flex items-center justify-center bg-foreground/30">
          <button
            type="button"
            onClick={() => void start()}
            className="flex min-h-20 items-center gap-3 rounded-full bg-secondary px-10 font-display text-3xl font-bold text-secondary-foreground shadow-pop transition-transform hover:scale-105"
          >
            <Maximize className="size-8" /> Start display
          </button>
        </div>
      )}
    </div>
  );
}
