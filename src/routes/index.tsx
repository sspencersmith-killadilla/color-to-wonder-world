import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Camera, Cpu, Printer, ShieldCheck, Sparkles, Trash2, Tv, UserX } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { CHARACTERS, demoSvg } from "@/lib/characters/registry";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StoryWorld Live — Color, scan, and watch it come alive" },
      { name: "description", content: "A privacy-first library experience: kids color a sheet, scan it on the library tablet, and see their character join an animated world on the big screen." },
      { property: "og:title", content: "StoryWorld Live" },
      { property: "og:description", content: "Color a sheet, scan it, and watch your character come alive on the big screen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const STEPS = [
  { icon: Printer, title: "Color a sheet", text: "Pick up a printed coloring sheet in the children's area, or print one at home.", to: "/templates" as const, cta: "See the sheets" },
  { icon: Camera, title: "Scan it", text: "Hold the sheet up to the library tablet, or scan the QR code on your coloring sheet with your own phone.", to: "/scan" as const, cta: "Open the scanner" },
  { icon: Tv, title: "Watch it come alive", text: "Your character swims, flies, marches or soars across the big screen with everyone else's.", to: "/world" as const, cta: "Watch the world" },
];

const PROMISES = [
  { icon: UserX, title: "No accounts, no tracking", text: "We never ask for emails, ages or contact details. A first name is optional." },
  { icon: Cpu, title: "Processed on the device", text: "The photo is cleaned up on the tablet itself. The original photo is never stored or sent." },
  { icon: Trash2, title: "Deleted every night", text: "Every drawing and name is deleted automatically at closing time." },
  { icon: ShieldCheck, title: "A grown-up approves", text: "Library staff can review each drawing before it appears on the screen." },
];

const SCENE: { id: string; x: string; y: string; s: string; v: number }[] = [
  { id: "rocket", x: "8%", y: "6%", s: "17%", v: 0 }, { id: "planet", x: "70%", y: "3%", s: "19%", v: 1 },
  { id: "bird", x: "40%", y: "20%", s: "13%", v: 0 }, { id: "dragon", x: "62%", y: "24%", s: "20%", v: 0 },
  { id: "knight", x: "14%", y: "44%", s: "18%", v: 0 }, { id: "princess", x: "36%", y: "45%", s: "17%", v: 0 },
  { id: "fish", x: "60%", y: "74%", s: "16%", v: 1 }, { id: "fish", x: "18%", y: "78%", s: "13%", v: 0 },
];

function ScenePreview() {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] border-8 border-foreground/90 shadow-pop"
      style={{ background: "linear-gradient(#2b2470 0%, #6fb7ff 22%, #c9f0ff 42%, #8fd19e 43%, #4fae5e 66%, #2cc3d6 67%, #0b4f8a 100%)" }}>
      {SCENE.map((c, i) => {
        const def = CHARACTERS.find((d) => d.id === c.id);
        if (!def) return null;
        return (
          <span key={i} aria-hidden className="absolute drop-shadow-md motion-safe:animate-[bob_4s_ease-in-out_infinite]"
            style={{ left: c.x, top: c.y, width: c.s, animationDelay: `${i * 0.4}s` }}
            dangerouslySetInnerHTML={{ __html: demoSvg(def, c.v, 200).replace("<svg ", '<svg style="width:100%;height:auto" ') }} />
        );
      })}
      <span className="absolute bottom-3 left-3 rounded-full bg-card/95 px-3 py-1 font-display text-sm text-foreground shadow">Live in the children's area</span>
    </div>
  );
}

function Home() {
  return (
    <PageShell>
      <style>{`@keyframes bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }`}</style>
      <section className="grid items-center gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-14">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold text-primary shadow-sm">
            <Sparkles className="size-4" /> A free, interactive library experience
          </p>
          <h1 className="mt-5 text-5xl font-bold leading-[1.05] text-foreground sm:text-6xl">
            Kids' drawings, <span className="text-secondary">brought to life</span> on the big screen.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Children color a printed sheet, scan it with the library tablet, and watch their character join a shared animated world, alongside friends from across the room.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="min-h-14 rounded-2xl bg-secondary px-7 text-lg text-secondary-foreground hover:bg-secondary/90">
              <Link to="/scan"><Camera /> Scan your drawing</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="min-h-14 rounded-2xl px-7 text-lg">
              <Link to="/templates"><Printer /> Print coloring sheets</Link>
            </Button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-primary" /> No sign-up. Drawings are deleted every night.</p>
        </div>
        <ScenePreview />
      </section>

      <section className="py-10" aria-labelledby="how">
        <h2 id="how" className="text-center text-3xl font-bold sm:text-4xl">How it works</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-col rounded-[1.75rem] bg-card p-6 shadow-pop">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><s.icon /></span>
                <span className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold">{s.title}</h3>
              <p className="mt-2 flex-1 text-muted-foreground">{s.text}</p>
              <Link to={s.to} className="mt-4 inline-flex min-h-12 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
                {s.cta} <ArrowRight className="size-4" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="my-10 rounded-[2rem] bg-card p-6 shadow-pop sm:p-10" aria-labelledby="privacy">
        <div className="max-w-2xl">
          <p className="font-display text-sm font-semibold uppercase tracking-wider text-primary">Built for families' trust</p>
          <h2 id="privacy" className="mt-2 text-3xl font-bold sm:text-4xl">Privacy comes first</h2>
          <p className="mt-3 text-muted-foreground">StoryWorld Live is designed for public libraries. It collects only the artwork and an optional first name, and nothing more.</p>
        </div>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map((p) => (
            <li key={p.title} className="rounded-2xl bg-sky-wash/60 p-5">
              <p.icon className="size-7 text-primary" />
              <h3 className="mt-3 font-display text-xl font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row">
        <p>© {new Date().getFullYear()} StoryWorld Live · Made for public libraries</p>
        <nav className="flex gap-2">
          <Link to="/world" className="inline-flex min-h-12 items-center px-3 underline-offset-4 hover:underline">Live world</Link>
          <Link to="/staff" className="inline-flex min-h-12 items-center px-3 underline-offset-4 hover:underline">Staff</Link>
        </nav>
      </footer>
    </PageShell>
  );
}
