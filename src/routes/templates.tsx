import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { ZONE_LABELS, type CharacterDef } from "@/lib/characters/registry";
import { useCatalog } from "@/hooks/use-catalog";
import { sheetSvg } from "@/lib/characters/sheet";
import { sheetScanUrl } from "@/lib/sheet-links";
import { downloadCanvas, svgToCanvas } from "@/lib/svg-raster";

export const Route = createFileRoute("/templates")({
  head: () => ({
    meta: [
      { title: "Printable Coloring Sheets — StoryWorld Live" },
      { name: "description", content: "Print bold coloring sheets for crayons and markers, then scan them into StoryWorld Live." },
      { property: "og:title", content: "Printable Coloring Sheets — StoryWorld Live" },
      { property: "og:description", content: "Seven characters to color: fish, rocket, planet, songbird, knight, princess and dragon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { screen?: string } => (typeof s["screen"] === "string" ? { screen: s["screen"] } : {}),
  component: Templates,
});

function Templates() {
  const [printing, setPrinting] = useState<string | null>(null);
  const [origin, setOrigin] = useState<string | null>(null);
  useEffect(() => setOrigin(window.location.origin), []);
  const { screen } = Route.useSearch();
  const { available: characters, query } = useCatalog(screen);

  const print = (id: string) => {
    setPrinting(id);
    requestAnimationFrame(() => { window.print(); setPrinting(null); });
  };
  const download = async (def: CharacterDef) => {
    if (!origin) return;
    const c = await svgToCanvas(sheetSvg(def, undefined, sheetScanUrl(origin, def.id, screen)), 1700, 2200, "#ffffff");
    downloadCanvas(c, `storyworld-${def.id}.png`);
  };

  return (
    <PageShell title="Coloring sheets">
      <h1 className="text-4xl font-bold sm:text-5xl print:hidden">Printable coloring sheets</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted-foreground print:hidden">
        Print on letter or A4 paper. Keep the four black corners visible when you scan.
      </p>
      {query.isError && <p role="alert" className="mt-6 text-lg">This screen is unavailable. Please ask library staff for an active screen.</p>}
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {(query.isSuccess ? characters : []).map((def) => (
          <article key={def.id} className="flex flex-col gap-4 rounded-[1.75rem] bg-card p-4 shadow-pop print:shadow-none">
            <div
              className={`aspect-[8.5/11] overflow-hidden rounded-xl border border-border bg-card ${printing === def.id ? "print-target" : ""}`}
              dangerouslySetInnerHTML={{ __html: sheetSvg(def, undefined, origin ? sheetScanUrl(origin, def.id, screen) : undefined) }}
            />
            <div className="flex items-center justify-between gap-2 print:hidden">
              <h2 className="text-2xl font-semibold">{def.emoji} {def.label}</h2>
              <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">{ZONE_LABELS[def.zone]}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 print:hidden">
              <Button size="lg" className="min-h-12" disabled={!origin} onClick={() => print(def.id)}><Printer /> Print Sheet</Button>
              <Button size="lg" variant="outline" className="min-h-12" disabled={!origin} onClick={() => void download(def)}><Download /> Download PNG</Button>
            </div>
          </article>
        ))}
      </div>
    </PageShell>
  );
}
