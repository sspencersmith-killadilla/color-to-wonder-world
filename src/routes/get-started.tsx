import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Library, Printer, ShieldCheck, Sparkles, Tv } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerCity } from "@/lib/world.functions";
import { CITY_ID, cityIdFromName } from "@/lib/cities";

export const Route = createFileRoute("/get-started")({
  head: () => ({
    meta: [
      { title: "Set up your library — StoryWorld Live" },
      { name: "description", content: "Any library or city can launch its own free, private StoryWorld in a minute: its own staff PIN, TV screens and drawings." },
      { property: "og:title", content: "Set up your library — StoryWorld Live" },
      { property: "og:description", content: "Launch your own StoryWorld for your library's children's area in a minute." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GetStarted,
});

const WELCOME = [
  { icon: Library, title: "Your own StoryWorld", text: "Your library gets its own staff page, TV screens, worlds and coloring sheets." },
  { icon: ShieldCheck, title: "Private and separate", text: "Your drawings never mix with any other library's, and are deleted every night." },
  { icon: Sparkles, title: "Free, no accounts", text: "No email or sign-up needed. You choose a staff PIN, and that's it." },
];

function GetStarted() {
  const register = useServerFn(registerCity);
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [idTouched, setIdTouched] = useState(false);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [tz, setTz] = useState("America/Chicago");
  const [done, setDone] = useState<{ id: string; screenId: string } | null>(null);
  const webName = idTouched ? id : cityIdFromName(name);
  const valid = name.trim().length >= 2 && CITY_ID.test(webName) && !webName.startsWith("main") && /^\d{4,12}$/.test(pin) && pin === pin2 && tz.length > 0;

  const m = useMutation({
    mutationFn: () => register({ data: { id: webName, name: name.trim(), cityPin: pin, timezone: tz } }),
    onSuccess: (r) => setDone(r),
    onError: (e) => {
      const msg = e instanceof Error ? e.message : "";
      toast.error(msg.includes("RATE_LIMIT") ? "A library was just set up from this network. Please try again in an hour."
        : msg.includes("taken") ? "That web name is already taken. Try another."
        : msg.includes("time zone") ? "We don't recognise that time zone. Try something like America/Chicago."
        : "Check the name, web name and PIN (4–12 digits), then try again.");
    },
  });

  if (done) return <PageShell title="Set up your library"><LaunchKit name={name.trim()} id={done.id} screenId={done.screenId} /></PageShell>;

  return (
    <PageShell title="Set up your library">
      <section className="mx-auto max-w-3xl py-8 text-center">
        <p className="font-semibold text-secondary">For libraries and cities</p>
        <h1 className="mt-2 font-display text-4xl font-bold sm:text-5xl">Welcome! Bring StoryWorld to your library</h1>
        <p className="mt-4 text-lg text-muted-foreground">Kids color a sheet, scan it, and watch their character join a living world on your big screen. Set up your own in about a minute — no permission or account needed.</p>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {WELCOME.map((w) => (
          <div key={w.title} className="rounded-[2rem] bg-card p-6 shadow-pop">
            <w.icon className="size-8 text-primary" />
            <h2 className="mt-3 font-display text-xl font-bold">{w.title}</h2>
            <p className="mt-1 text-muted-foreground">{w.text}</p>
          </div>
        ))}
      </section>
      <form className="mx-auto mt-8 grid max-w-2xl gap-4 rounded-[2rem] bg-card p-6 shadow-pop" onSubmit={(e) => { e.preventDefault(); if (valid) m.mutate(); }}>
        <h2 className="font-display text-2xl font-bold">Tell us about your library</h2>
        <label className="grid gap-1"><span className="font-semibold">Library or city name</span>
          <Input className="h-12" value={name} maxLength={48} onChange={(e) => setName(e.target.value)} placeholder="Frisco Public Library" /></label>
        <label className="grid gap-1"><span className="font-semibold">Web name</span>
          <Input className="h-12" value={webName} maxLength={31} onChange={(e) => { setIdTouched(true); setId(e.target.value.toLowerCase()); }} placeholder="frisco" />
          <span className="text-sm text-muted-foreground">Lowercase letters, numbers and dashes. Your staff page will be /staff?city={webName || "…"}</span></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1"><span className="font-semibold">Choose a staff PIN</span>
            <Input className="h-12" type="password" inputMode="numeric" autoComplete="new-password" value={pin} maxLength={12} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            <span className="text-sm text-muted-foreground">4–12 digits. Write it down — we can't show it again.</span></label>
          <label className="grid gap-1"><span className="font-semibold">Type the PIN again</span>
            <Input className="h-12" type="password" inputMode="numeric" autoComplete="new-password" value={pin2} maxLength={12} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} />
            {pin2.length > 0 && pin !== pin2 && <span className="text-sm text-destructive">The PINs don't match.</span>}</label>
        </div>
        <label className="grid gap-1"><span className="font-semibold">Time zone</span>
          <Input className="h-12" value={tz} maxLength={64} onChange={(e) => setTz(e.target.value)} onFocus={() => { if (tz === "America/Chicago") setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); }} />
          <span className="text-sm text-muted-foreground">Used to delete drawings at your closing time each night.</span></label>
        <Button type="submit" size="lg" className="min-h-12" disabled={!valid || m.isPending}>{m.isPending ? "Setting up…" : "Launch our StoryWorld"}</Button>
      </form>
    </PageShell>
  );
}

function LaunchKit({ name, id, screenId }: { name: string; id: string; screenId: string }) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const links = [
    { icon: ShieldCheck, label: "Staff dashboard", url: `${origin}/staff?city=${id}` },
    { icon: Tv, label: "TV display", url: `${origin}/world?screen=${screenId}` },
    { icon: Printer, label: "Coloring sheets to print", url: `${origin}/templates?screen=${screenId}` },
  ];
  const copy = (t: string) => void navigator.clipboard.writeText(t).then(() => toast.success("Link copied"));
  return (
    <section className="mx-auto max-w-2xl py-8">
      <div className="rounded-[2rem] bg-card p-6 shadow-pop">
        <h1 className="font-display text-3xl font-bold">🎉 {name} is ready!</h1>
        <p className="mt-2 text-muted-foreground">Save these links — print this page or bookmark them. Sign in to your staff dashboard with the PIN you just chose.</p>
        <ul className="mt-6 grid gap-3">
          {links.map((l) => (
            <li key={l.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border-4 border-border p-4">
              <div className="min-w-0"><p className="flex items-center gap-2 font-semibold"><l.icon className="size-5 shrink-0 text-primary" /> {l.label}</p>
                <p className="truncate text-sm text-muted-foreground">{l.url}</p></div>
              <Button variant="outline" className="min-h-12 shrink-0 print:hidden" onClick={() => copy(l.url)} aria-label={`Copy ${l.label} link`}><Copy /></Button>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <Button asChild size="lg" className="min-h-12"><Link to="/staff" search={{ city: id }}>Go to your staff dashboard</Link></Button>
          <Button variant="outline" size="lg" className="min-h-12" onClick={() => window.print()}><Printer /> Print this page</Button>
        </div>
      </div>
    </section>
  );
}
