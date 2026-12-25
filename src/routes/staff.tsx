import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Suspense, lazy, useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, EyeOff, Eye, Lock, LogOut, Trash2, TriangleAlert, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useCatalog } from "@/hooks/use-catalog";
import { ContentStudio } from "@/components/staff/ContentStudio";
import { ScreensPanel } from "@/components/staff/ScreensPanel";
import { THEMES } from "@/lib/themes";
import { getCityLabel, getStaffData, staffAction, staffLogin, updateScreen, updateSettings } from "@/lib/world.functions";
import { CITY_ID, staffCredential } from "@/lib/cities";

const ReportsPanel = lazy(() => import("@/components/staff/ReportsPanel").then((m) => ({ default: m.ReportsPanel })));
type StaffTab = "approvals" | "reports" | "setup";

export const Route = createFileRoute("/staff")({
  validateSearch: (search: Record<string, unknown>): { tab?: "reports" | "setup"; city?: string } => {
    const city = typeof search["city"] === "string" && CITY_ID.test(search["city"]) && search["city"] !== "main" ? search["city"] : undefined;
    const tab = search["tab"] === "setup" ? "setup" as const : search["tab"] === "reports" ? "reports" as const : undefined;
    return { ...(tab ? { tab } : {}), ...(city ? { city } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Staff — StoryWorld Live" },
      { name: "description", content: "Staff dashboard for StoryWorld Live." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Staff — StoryWorld Live" },
      { property: "og:description", content: "Staff dashboard for StoryWorld Live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffPage,
});

const PIN_KEY = "storyworld-staff-pin";

function StaffPage() {
  const city = Route.useSearch().city;
  return <StaffSession key={city ?? "main"} city={city} />;
}

function StaffSession({ city }: { city: string | undefined }) {
  const [pin, setPin] = useState<string | null>(null);
  const storeKey = `${PIN_KEY}:${city ?? "main"}`;
  useEffect(() => { setPin(sessionStorage.getItem(storeKey)); }, [storeKey]);
  const signOut = () => { sessionStorage.removeItem(storeKey); setPin(null); };
  return (
    <PageShell title="Staff">
      {pin ? <Dashboard pin={pin} onSignOut={signOut} /> : <PinGate city={city} onOk={(p) => { sessionStorage.setItem(storeKey, p); setPin(p); }} />}
    </PageShell>
  );
}

function PinGate({ city, onOk }: { city: string | undefined; onOk: (pin: string) => void }) {
  const [value, setValue] = useState("");
  const login = useServerFn(staffLogin);
  const cityLabel = useServerFn(getCityLabel);
  const cityQ = useQuery({ queryKey: ["city-label", city], queryFn: () => cityLabel({ data: { id: city ?? "" } }), enabled: !!city });
  const m = useMutation({
    mutationFn: (p: string) => login({ data: { pin: p } }),
    onSuccess: (r, p) => (r.ok ? onOk(p) : toast.error("That PIN didn't match.")),
    onError: () => toast.error("Couldn't check the PIN. Try again."),
  });
  return (
    <form
      className="mx-auto mt-10 max-w-sm rounded-[2rem] bg-card p-8 text-center shadow-pop"
      onSubmit={(e) => { e.preventDefault(); if (value) m.mutate(staffCredential(city, value)); }}
    >
      <Lock className="mx-auto size-10 text-primary" />
      <h1 className="mt-3 text-3xl font-bold">Staff PIN</h1>
      {city && <p className="mt-2 text-muted-foreground">{cityQ.data?.name ?? (cityQ.isSuccess ? "Unknown city" : city)}</p>}
      <Input
        type="password" inputMode="numeric" autoComplete="off" aria-label="Staff PIN" value={value}
        onChange={(e) => setValue(e.target.value)} className="mt-5 h-14 text-center text-2xl tracking-widest"
      />
      <Button type="submit" size="lg" className="mt-4 min-h-14 w-full text-lg" disabled={m.isPending}>Unlock</Button>
    </form>
  );
}

function Dashboard({ pin, onSignOut }: { pin: string; onSignOut: () => void }) {
  const tab: StaffTab = Route.useSearch().tab ?? "approvals";
  const navigate = Route.useNavigate();
  const setTab = (t: StaffTab) => void navigate({ to: ".", search: (prev) => ({ ...(prev.city ? { city: prev.city } : {}), ...(t !== "approvals" ? { tab: t } : {}) }), replace: true });
  const qc = useQueryClient();
  const key = ["staff", pin];
  const fetchData = useServerFn(getStaffData);
  const act = useServerFn(staffAction);
  const save = useServerFn(updateSettings);
  const saveScreen = useServerFn(updateScreen);
  const [picked, setScreenId] = useState<string | null>(null);
  const q = useQuery({ queryKey: key, queryFn: () => fetchData({ data: { pin } }), refetchInterval: 30_000, retry: false });
  const screenId = q.data?.screens.some((s) => s.id === picked) ? picked! : q.data?.screens[0]?.id ?? "main";
  const { characters, worlds } = useCatalog(q.data ? screenId : undefined, pin);
  const labelFor = (id: string) => characters.find((c) => c.id === id)?.label ?? "Character";

  useEffect(() => {
    const ch = supabase.channel("world").on("broadcast", { event: "changed" }, () => void qc.invalidateQueries({ queryKey: ["staff"] })).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [qc]);

  useEffect(() => { if (q.error?.message.includes("Wrong PIN")) onSignOut(); }, [q.error, onSignOut]);

  const action = useMutation({
    mutationFn: (v: { action: "approve" | "reject" | "remove" | "hideName" | "showName" | "clearWorld"; id?: string }) =>
      act({ data: { pin, ...v } }),
    onSuccess: (_r, v) => { if (v.action === "clearWorld") toast.success("The world has been cleared."); void qc.invalidateQueries({ queryKey: ["staff"] }); },
    onError: () => toast.error("That didn't work. Please try again."),
  });
  const settings = useMutation({
    mutationFn: (v: { approvalMode?: boolean; soundOn?: boolean; characterMinutes?: number; zoneLimit?: number; reloadTime?: string; cleanupTime?: string; timezone?: string }) =>
      save({ data: { pin, ...v } }),
    onSuccess: () => { toast.success("Saved"); void qc.invalidateQueries({ queryKey: ["staff"] }); },
    onError: () => toast.error("Couldn't save. Please try again."),
  });

  const screenTheme = useMutation({
    mutationFn: (v: { id: string; theme: string }) => saveScreen({ data: { pin, ...v } }),
    onSuccess: () => { toast.success("Saved"); void qc.invalidateQueries({ queryKey: ["staff"] }); },
    onError: () => toast.error("Couldn't save. Please try again."),
  });

  if (q.isPending) return <p className="mt-10 text-center text-lg text-muted-foreground">Loading…</p>;
  if (q.isError || !q.data) return <p className="mt-10 text-center text-lg">Couldn't load the dashboard. <Button variant="link" onClick={() => void q.refetch()}>Retry</Button></p>;
  const d = q.data;
  const pending = d.scans.filter((s) => s.status === "pending");
  const live = d.scans.filter((s) => s.status === "approved");
  const screen = d.screens.find((s) => s.id === screenId) ?? d.screens[0];
  const multi = d.screens.length > 1;
  const screenName = (id: string) => d.screens.find((s) => s.id === id)?.label ?? "Main screen";
  const worldLabel = (id: string) => THEMES.find((t) => t.id === id)?.label ?? worlds.find((w) => w.id === id)?.label ?? "World";
  const counts: Record<string, number> = {};
  for (const s of live) counts[s.screenId] = (counts[s.screenId] ?? 0) + 1;
  const deviceTz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-4xl font-bold">Staff dashboard</h1>
          {!d.city.isMain && <p className="mt-1 text-lg text-muted-foreground">{d.city.name}</p>}
        </div>
        <Button variant="outline" size="lg" className="min-h-12" onClick={onSignOut}><LogOut /> Lock</Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-3 print:hidden">
        <Stat label="Scans today" value={d.scansToday} />
        <Stat label="Waiting for approval" value={pending.length} />
        <Stat label="On the TV now" value={live.length} />
      </section>

      <Tabs value={tab} onValueChange={(v) => setTab(v === "setup" || v === "reports" ? v : "approvals")} className="grid gap-6">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-2 rounded-2xl p-2 sm:w-fit print:hidden">
          <TabsTrigger value="approvals" className="min-h-12 px-5 text-base">Approvals{pending.length > 0 ? ` (${pending.length})` : ""}</TabsTrigger>
          <TabsTrigger value="reports" className="min-h-12 px-5 text-base">Reports</TabsTrigger>
          <TabsTrigger value="setup" className="min-h-12 px-5 text-base">Settings & worlds</TabsTrigger>
        </TabsList>
        <TabsContent value="approvals" className="mt-0 grid gap-6">
      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <h2 className="text-2xl font-bold">Approval queue</h2>
        {pending.length === 0 ? <p className="mt-3 text-muted-foreground">Nothing waiting right now.</p> : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pending.map((s) => (
              <li key={s.id} className="rounded-2xl border border-border p-3">
                <Thumb url={s.url} size="lg" />
                <p className="mt-2 font-display text-xl">{s.firstName ?? "No name"} · {labelFor(s.characterId)}</p>
                {s.reviewReason && (
                  <p className="mt-2 flex items-start gap-2 rounded-xl bg-accent/50 p-3 text-sm font-semibold text-accent-foreground">
                    <TriangleAlert className="mt-0.5 size-5 shrink-0" />
                    <span>Outline needs review{s.outlineScore !== null ? ` · ${Math.round(s.outlineScore * 100)}% match` : ""}. {s.reviewReason === "outline-mismatch" ? "Check that this is the selected sheet." : s.reviewReason}</span>
                  </p>
                )}
                {multi && <p className="text-sm text-muted-foreground">For {screenName(s.screenId)}</p>}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button size="lg" className="min-h-14 bg-success text-success-foreground hover:bg-success/90" onClick={() => action.mutate({ action: "approve", id: s.id })}><Check /> Approve</Button>
                  <Button size="lg" variant="destructive" className="min-h-14" onClick={() => action.mutate({ action: "reject", id: s.id })}><X /> Reject</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[2rem] bg-card p-6 shadow-pop">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">On the TV now</h2>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="lg" className="min-h-12"><Trash2 /> Clear the world</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear the world?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes every patron character and deletes all scans and names, including the approval queue. The demo characters are hidden on every screen too, so the stages are empty. Turn them back on with each screen's Demo characters switch.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="min-h-12">Cancel</AlertDialogCancel>
                <AlertDialogAction className="min-h-12 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => action.mutate({ action: "clearWorld" })}>
                  Yes, clear everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        {live.length === 0 ? <p className="mt-3 text-muted-foreground">Only the sample characters are on the TV.</p> : (
          <div className="mt-4 grid gap-6">
          {d.screens.filter((sc) => live.some((s) => s.screenId === sc.id)).concat(live.some((s) => !d.screens.some((sc) => sc.id === s.screenId)) ? [{ id: "__other", label: "Other screens", theme: "storybook", showSamples: false, archived: false }] : []).map((sc) => (
          <div key={sc.id}>
          {multi && <h3 className="mb-2 font-display text-xl">{sc.label} <span className="text-base text-muted-foreground">({live.filter((s) => sc.id === "__other" ? !d.screens.some((x) => x.id === s.screenId) : s.screenId === sc.id).length})</span></h3>}
          <ul className="grid gap-3">
            {live.filter((s) => sc.id === "__other" ? !d.screens.some((x) => x.id === s.screenId) : s.screenId === sc.id).slice().reverse().map((s) => (
              <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border p-2 sm:flex">
                <Thumb url={s.url} size="sm" />
                <div className="min-w-0 sm:flex-1">
                  <p className="truncate font-display text-lg">{s.firstName ?? "No name"} {s.nameHidden && <span className="text-sm text-muted-foreground">(name hidden)</span>}</p>
                  <p className="text-sm text-muted-foreground">{labelFor(s.characterId)} · {new Date(s.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>
                </div>
                <div className="col-span-2 flex gap-2">
                  {s.firstName && (
                    <Button variant="outline" size="lg" className="min-h-12" onClick={() => action.mutate({ action: s.nameHidden ? "showName" : "hideName", id: s.id })}>
                      {s.nameHidden ? <><Eye /> Show name</> : <><EyeOff /> Hide name</>}
                    </Button>
                  )}
                  <Button variant="destructive" size="lg" className="min-h-12" onClick={() => action.mutate({ action: "remove", id: s.id })}><Trash2 /> Remove</Button>
                </div>
              </li>
            ))}
          </ul>
          </div>
          ))}
          </div>
        )}
      </section>
        </TabsContent>
        <TabsContent value="reports" className="mt-0 grid gap-6">
          <Suspense fallback={<p className="text-center text-lg text-muted-foreground">Loading…</p>}>
            <ReportsPanel
              pin={pin} libraryName={d.city.isMain ? "StoryWorld Live" : d.city.name}
              sheetLabel={(id) => characters.find((c) => c.id === id)?.label ?? "Removed sheet"}
              screenLabel={(id) => [...d.screens, ...d.archivedScreens].find((s) => s.id === id)?.label ?? "Removed screen"}
              worldLabel={(id) => THEMES.find((t) => t.id === id)?.label ?? worlds.find((w) => w.id === id)?.label ?? (id === "unknown" ? "Not recorded" : "Removed world")}
            />
          </Suspense>
        </TabsContent>
        <TabsContent value="setup" className="mt-0 grid gap-6">
      <section className="grid gap-4 rounded-[2rem] bg-card p-6 shadow-pop md:grid-cols-2">
        <Toggle
          label="Approval mode" hint="New scans wait here until you approve them."
          checked={d.settings.approvalMode} onChange={(v) => settings.mutate({ approvalMode: v })}
        />
        <Toggle label="TV sound" hint="Soft chimes when characters arrive." checked={d.settings.soundOn} onChange={(v) => settings.mutate({ soundOn: v })} />
        <NumberField label="Minutes each character stays on the TV" hint="0 = stay until the nightly cleanup" max={600} value={d.settings.characterMinutes} onSave={(v) => settings.mutate({ characterMinutes: v })} />
        <NumberField label="Most characters per area (sky, ocean…)" hint="A new one bumps the oldest. 0 = no limit" max={30} value={d.settings.zoneLimit} onSave={(v) => settings.mutate({ zoneLimit: v })} />
        <TimeField label="Nightly TV reload" value={d.settings.reloadTime} onSave={(v) => settings.mutate({ reloadTime: v })} />
        <TimeField label="Delete all scans each night at" value={d.settings.cleanupTime} onSave={(v) => settings.mutate({ cleanupTime: v })} />
        <div className="md:col-span-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          Library time zone: <strong className="text-foreground">{d.settings.timezone}</strong>
          {deviceTz && deviceTz !== d.settings.timezone && (
            <Button variant="outline" size="sm" className="min-h-12" onClick={() => settings.mutate({ timezone: deviceTz })}>Use {deviceTz}</Button>
          )}
        </div>
      </section>

      <ScreensPanel pin={pin} screens={d.screens} archivedScreens={d.archivedScreens} selected={screen?.id ?? screenId} onSelect={(id) => setScreenId(id === "main" ? null : id)} worldLabel={worldLabel} counts={counts} />

      <ContentStudio pin={pin} screenId={screen?.id ?? screenId} theme={screen?.theme ?? "storybook"} screenLabel={multi ? screen?.label : undefined} onTheme={(theme) => screenTheme.mutate({ id: screen?.id ?? screenId, theme })} />


        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[1.5rem] bg-card p-5 shadow-pop">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-5xl font-bold text-primary">{value}</p>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-16 items-center justify-between gap-4 rounded-2xl bg-muted p-4">
      <span><span className="block font-display text-xl">{label}</span><span className="text-sm text-muted-foreground">{hint}</span></span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} className="scale-125" />
    </label>
  );
}

function NumberField({ label, hint, max, value, onSave }: { label: string; hint: string; max: number; value: number; onSave: (v: number) => void }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  const n = Number(v);
  const valid = v !== "" && Number.isInteger(n) && n >= 0 && n <= max;
  return (
    <label className="flex min-h-16 flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted p-4">
      <span><span className="block font-display text-xl">{label}</span><span className="block text-sm text-muted-foreground">{hint}</span></span>
      <span className="flex gap-2">
        <Input type="number" min={0} max={max} value={v} onChange={(e) => setV(e.target.value)} className="h-12 w-28 bg-card text-lg" aria-label={label} />
        <Button size="lg" className="min-h-12" disabled={!valid || n === value} onClick={() => onSave(n)}>Save</Button>
      </span>
    </label>
  );
}

function TimeField({ label, value, onSave }: { label: string; value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <label className="flex min-h-16 flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted p-4">
      <span className="font-display text-xl">{label}</span>
      <span className="flex gap-2">
        <Input type="time" value={v} onChange={(e) => setV(e.target.value)} className="h-12 w-36 bg-card text-lg" aria-label={label} />
        <Button size="lg" className="min-h-12" disabled={v === value || !v} onClick={() => onSave(v)}>Save</Button>
      </span>
    </label>
  );
}

function Thumb({ url, size }: { url: string; size: "sm" | "lg" }) {
  return (
    <div className={`${size === "lg" ? "aspect-square w-full" : "size-16 shrink-0"} overflow-hidden rounded-xl`} style={{ background: "linear-gradient(var(--world-sky-top), var(--world-sky))" }}>
      {url && <img src={url} alt="" className="h-full w-full object-contain p-1" loading="lazy" />}
    </div>
  );
}
