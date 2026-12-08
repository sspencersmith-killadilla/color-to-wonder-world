import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Building2, Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { changeCityPin, deleteCity, getCities } from "@/lib/world.functions";
import { Link } from "@tanstack/react-router";

/** Main installation only: give another library system its own separate StoryWorld on this site. */
export function CitiesPanel({ pin }: { pin: string }) {
  const qc = useQueryClient();
  const list = useServerFn(getCities);
  const setPin = useServerFn(changeCityPin);
  const del = useServerFn(deleteCity);
  const q = useQuery({ queryKey: ["staff", "cities", pin], queryFn: () => list({ data: { pin } }) });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["staff", "cities"] });
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const pinM = useMutation({
    mutationFn: (v: { id: string; cityPin: string }) => setPin({ data: { pin, ...v } }),
    onSuccess: () => toast.success("PIN changed"),
    onError: () => toast.error("Use a PIN of 4–12 digits."),
  });
  const delM = useMutation({
    mutationFn: (cid: string) => del({ data: { pin, id: cid } }),
    onSuccess: () => { toast.success("City removed"); refresh(); },
    onError: () => toast.error("Couldn't remove that city."),
  });
  const copy = (text: string) => void navigator.clipboard.writeText(text).then(() => toast.success("Link copied"));
  const others = (q.data?.cities ?? []).filter((c) => c.id !== "main");

  return (
    <section className="rounded-[2rem] bg-card p-6 shadow-pop">
      <h2 className="flex items-center gap-2 text-2xl font-bold"><Building2 className="size-6 text-primary" /> Cities</h2>
      <p className="mt-1 text-muted-foreground">
        Libraries that have set up their own StoryWorld on this site. Each city has its own staff PIN, screens, worlds, characters,
        settings and closing-time cleanup, and never sees anyone else's drawings.
      </p>

      <ul className="mt-4 grid gap-3">
        {others.length === 0 && <li className="text-muted-foreground">No other cities yet.</li>}
        {others.map((c) => <CityRow key={c.id} city={c} origin={origin} onCopy={copy} onPin={(p) => pinM.mutate({ id: c.id, cityPin: p })} onRemove={() => delM.mutate(c.id)} />)}
      </ul>

      <p className="mt-6 rounded-2xl bg-muted p-4 text-muted-foreground">New libraries set themselves up on the <Link to="/get-started" className="font-semibold text-primary underline">Set up your library</Link> page.</p>
    </section>
  );
}

function CityRow({ city, origin, onCopy, onPin, onRemove }: {
  city: { id: string; name: string }; origin: string; onCopy: (t: string) => void; onPin: (p: string) => void; onRemove: () => void;
}) {
  const [newPin, setNewPin] = useState("");
  const staffUrl = `${origin}/staff?city=${city.id}`;
  const tvUrl = `${origin}/world?screen=${city.id}-main`;
  return (
    <li className="grid gap-3 rounded-2xl border-4 border-border p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-xl">{city.name}</p>
          <p className="truncate text-sm text-muted-foreground">{city.id}</p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="outline" size="lg" className="min-h-12 shrink-0" aria-label={`Remove ${city.name}`}><Trash2 /></Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {city.name}?</AlertDialogTitle>
              <AlertDialogDescription>Their screens stop working and today's drawings are deleted. Their staff can no longer sign in.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Keep</AlertDialogCancel><AlertDialogAction onClick={onRemove}>Remove city</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-12" onClick={() => onCopy(staffUrl)}><Copy /> Copy staff link</Button>
        <Button variant="outline" className="min-h-12" onClick={() => onCopy(tvUrl)}><Copy /> Copy TV link</Button>
      </div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (/^\d{4,12}$/.test(newPin)) { onPin(newPin); setNewPin(""); } }}>
        <Input className="h-12 max-w-48" type="password" inputMode="numeric" autoComplete="new-password" aria-label={`New PIN for ${city.name}`} placeholder="New PIN"
          value={newPin} maxLength={12} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} />
        <Button type="submit" variant="outline" className="min-h-12" disabled={!/^\d{4,12}$/.test(newPin)}><KeyRound /> Change PIN</Button>
      </form>
    </li>
  );
}
