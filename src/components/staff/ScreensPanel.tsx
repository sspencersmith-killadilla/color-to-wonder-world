import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, Monitor, Plus, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { addScreen, removeScreen, updateScreen } from "@/lib/world.functions";

export type StaffScreen = { id: string; label: string; theme: string; showSamples: boolean };

/** Each TV and its printed sheets use the same screen id. */
export function ScreensPanel({ pin, screens, selected, onSelect, worldLabel, counts }: {
  pin: string; screens: StaffScreen[]; selected: string; onSelect: (id: string) => void;
  worldLabel: (id: string) => string; counts: Record<string, number>;
}) {
  const qc = useQueryClient();
  const add = useServerFn(addScreen);
  const del = useServerFn(removeScreen);
  const upd = useServerFn(updateScreen);
  const [label, setLabel] = useState("");
  const refresh = () => void qc.invalidateQueries({ queryKey: ["staff"] });
  const addM = useMutation({
    mutationFn: () => add({ data: { pin, label: label.trim() } }),
    onSuccess: (r) => { setLabel(""); onSelect(r.id); toast.success("Screen added"); refresh(); },
    onError: () => toast.error("Use 2–28 letters or numbers for the name."),
  });
  const delM = useMutation({
    mutationFn: (id: string) => del({ data: { pin, id } }),
    onSuccess: () => { onSelect(screens[0]?.id ?? "main"); toast.success("Screen removed"); refresh(); },
    onError: () => toast.error("Couldn't remove that screen."),
  });
  const updM = useMutation({
    mutationFn: (v: { id: string; showSamples: boolean }) => upd({ data: { pin, ...v } }),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't save. Please try again."),
  });
  const link = (id: string) => `${typeof window !== "undefined" ? window.location.origin : ""}/world${id === "main" ? "" : `?screen=${id}`}`;

  return (
    <section className="rounded-[2rem] bg-card p-6 shadow-pop">
      <h2 className="text-2xl font-bold">Screens</h2>
      <p className="mt-1 text-muted-foreground">Each TV has its own world. Print sheets for the room so their QR codes send drawings to that screen.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {screens.map((s) => {
          const on = s.id === selected;
          return (
            <li key={s.id} className={`rounded-2xl border-4 p-4 ${on ? "border-secondary" : "border-border"}`}>
              <button type="button" className="flex w-full items-center gap-3 text-left" aria-pressed={on} onClick={() => onSelect(s.id)}>
                <Monitor className="size-6 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-xl">{s.label}</span>
                  <span className="block text-sm text-muted-foreground">{worldLabel(s.theme)} · {counts[s.id] ?? 0} on screen</span>
                </span>
                {on && <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">Editing</span>}
              </button>
              <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
                <span>Demo characters</span>
                <Switch checked={s.showSamples} onCheckedChange={(v) => updM.mutate({ id: s.id, showSamples: v })} />
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button asChild variant="outline" size="lg" className="min-h-12">
                  <a href={link(s.id)} target="_blank" rel="noreferrer"><ExternalLink /> Open TV</a>
                </Button>
                <Button asChild variant="outline" size="lg" className="min-h-12">
                  <a href={`/templates?screen=${encodeURIComponent(s.id)}`} target="_blank" rel="noreferrer"><Printer /> Print sheets</a>
                </Button>
                <Button variant="outline" size="lg" className="min-h-12" onClick={() => void navigator.clipboard?.writeText(link(s.id)).then(() => toast.success("Link copied"))}><Copy /> Copy link</Button>
                {s.id !== "main" && !s.id.endsWith("-main") && (
                  <Button variant="outline" size="lg" className="min-h-12" onClick={() => { if (confirm(`Remove "${s.label}"?`)) delM.mutate(s.id); }}><Trash2 /> Remove</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (label.trim().length >= 2) addM.mutate(); }}>
        <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={28} placeholder="New screen name, e.g. Story Corner" className="min-h-12 max-w-sm flex-1" aria-label="New screen name" />
        <Button type="submit" size="lg" className="min-h-12" disabled={addM.isPending}><Plus /> Add screen</Button>
      </form>
    </section>
  );
}
