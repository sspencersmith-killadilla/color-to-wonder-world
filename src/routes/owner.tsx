import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Building2, Copy, KeyRound, LockKeyhole, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { getOwnerLibraries, getOwnerStatus, ownerLogin, ownerLogout, ownerRemoveLibrary, ownerResetPin } from "@/lib/owner.functions";

export const Route = createFileRoute("/owner")({
  validateSearch: (s: Record<string, unknown>): { page?: number } => typeof s["page"] === "number" ? { page: s["page"] } : {},
  head: () => ({ meta: [
    { title: "Site owner — StoryWorld Live" }, { name: "description", content: "Private library management for the StoryWorld site owner." },
    { name: "robots", content: "noindex,nofollow" }, { property: "og:title", content: "Site owner — StoryWorld Live" },
    { property: "og:description", content: "Private library management for the StoryWorld site owner." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: OwnerPage,
});
function OwnerPage() {
  const qc = useQueryClient();
  const statusFn = useServerFn(getOwnerStatus);
  const loginFn = useServerFn(ownerLogin);
  const logoutFn = useServerFn(ownerLogout);
  const status = useQuery({ queryKey: ["owner", "status"], queryFn: () => statusFn(), retry: false });
  const [password, setPassword] = useState("");
  const login = useMutation({ mutationFn: () => loginFn({ data: { password } }), onSuccess: (r) => {
    setPassword(""); if (r.ok) void qc.invalidateQueries({ queryKey: ["owner"] }); else toast.error("That owner password didn’t match.");
  }, onError: () => toast.error("Couldn’t sign in. Please try again.") });
  const logout = useMutation({ mutationFn: () => logoutFn(), onSuccess: () => { qc.removeQueries({ queryKey: ["owner", "libraries"] }); void qc.invalidateQueries({ queryKey: ["owner", "status"] }); } });
  return <PageShell title="Site owner">
    {status.isPending ? <p className="mt-8 text-center" role="status">Checking owner access…</p> : status.data?.signedIn ? <>
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-4xl font-bold">Owner dashboard</h1><p className="mt-2 text-muted-foreground">Manage libraries separately from every staff portal.</p></div><Button className="min-h-12" variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}><LogOut /> Lock owner page</Button></div>
      <OwnerLibraries />
    </> : <form className="mx-auto mt-10 max-w-md rounded-[2rem] bg-card p-8 shadow-pop" onSubmit={(e) => { e.preventDefault(); login.mutate(); }}>
      <LockKeyhole className="size-10 text-primary" /><h1 className="mt-4 text-3xl font-bold">Site owner sign-in</h1><p className="mt-2 text-muted-foreground">Use your separate owner password. Library staff PINs do not open this page.</p>
      <label className="mt-6 grid gap-2">Owner password<Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-14" /></label>
      <Button type="submit" className="mt-4 min-h-14 w-full" disabled={!password || login.isPending}>{login.isPending ? "Signing in…" : "Unlock owner page"}</Button>
    </form>}
  </PageShell>;
}
function OwnerLibraries() {
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const page = Math.max(0, Math.floor(search.page ?? 0));
  const qc = useQueryClient(); const list = useServerFn(getOwnerLibraries);
  const reset = useServerFn(ownerResetPin); const remove = useServerFn(ownerRemoveLibrary);
  const q = useQuery({ queryKey: ["owner", "libraries", page], queryFn: () => list({ data: { page } }), retry: false });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["owner", "libraries"] });
  const pin = useMutation({ mutationFn: (v: { id: string; pin: string }) => reset({ data: v }), onSuccess: () => toast.success("Library PIN reset. Share it privately with their administrator."), onError: () => toast.error("Couldn’t reset the PIN. Unlock the owner page and try again.") });
  const del = useMutation({ mutationFn: (id: string) => remove({ data: { id } }), onSuccess: () => { toast.success("Library removed"); refresh(); }, onError: () => { toast.error("Removal did not finish. Try again; no other library was changed."); refresh(); } });
  if (q.isPending) return <p className="mt-8" role="status">Loading libraries…</p>;
  if (q.isError) return <p className="mt-8" role="alert">Couldn’t load libraries. <Button variant="outline" className="min-h-12" onClick={() => { void qc.invalidateQueries({ queryKey: ["owner"] }); }}>Retry</Button></p>;
  return <section className="mt-8 rounded-[2rem] bg-card p-6 shadow-pop"><h2 className="flex items-center gap-2 text-2xl font-bold"><Building2 /> Libraries</h2><p className="mt-2 text-muted-foreground">The founding library is protected from removal. Other libraries create themselves through Set up your library.</p>
    <ul className="mt-5 grid gap-4">{q.data.libraries.map((c) => <LibraryRow key={c.id} library={c} pending={pin.isPending || del.isPending} reset={(newPin) => pin.mutate({ id: c.id, pin: newPin })} remove={() => del.mutate(c.id)} />)}</ul>
    {q.data.libraries.length === 0 && <p className="mt-4 text-muted-foreground">No libraries on this page.</p>}
    <div className="mt-6 flex flex-wrap items-center gap-3"><Button className="min-h-12" variant="outline" disabled={page === 0} onClick={() => void navigate({ search: { page: page - 1 } })}>Previous</Button><span>Page {page + 1} · {q.data.total} libraries</span><Button className="min-h-12" variant="outline" disabled={(page + 1) * 50 >= q.data.total} onClick={() => void navigate({ search: { page: page + 1 } })}>Next</Button></div>
  </section>;
}
function LibraryRow({ library: c, pending, reset, remove }: { library: { id: string; name: string; active: boolean; drawings30: number }; pending: boolean; reset: (pin: string) => void; remove: () => void }) {
  const [pin, setPin] = useState("");
  const copy = (path: string) => void navigator.clipboard.writeText(`${window.location.origin}${path}`).then(() => toast.success("Link copied"), () => toast.error("Couldn’t copy the link."));
  return <li className="rounded-2xl border border-border p-4"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><div className="min-w-0"><h3 className="truncate font-display text-xl">{c.name}</h3><p className="break-all text-sm text-muted-foreground">{c.id} · {c.active ? "Active" : "Removed"}{c.active ? ` · ${c.drawings30} ${c.drawings30 === 1 ? "drawing" : "drawings"} in the last 30 days` : ""}</p></div>{c.active && <AlertDialog><AlertDialogTrigger asChild><Button variant="outline" className="size-12" disabled={pending} aria-label={`Remove library ${c.name}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remove {c.name}?</AlertDialogTitle><AlertDialogDescription>Their staff lose access, their screens stop accepting drawings and their stored drawings and names are deleted. This is not an archive and cannot be restored here.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep library</AlertDialogCancel><AlertDialogAction onClick={remove}>Remove library</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}</div>
    {c.active && <><div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" className="min-h-12" onClick={() => copy(`/staff?city=${c.id}`)}><Copy /> Copy staff link</Button><Button variant="outline" className="min-h-12" onClick={() => copy(`/world?screen=${c.id}-main`)}><Copy /> Copy TV link</Button></div><form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (/^\d{4,12}$/.test(pin)) { reset(pin); setPin(""); } }}><Input type="password" inputMode="numeric" autoComplete="new-password" aria-label={`New staff PIN for ${c.name}`} placeholder="New staff PIN" value={pin} maxLength={12} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="h-12 max-w-64" /><Button variant="outline" className="min-h-12" type="submit" disabled={pending || !/^\d{4,12}$/.test(pin)}><KeyRound /> Reset staff PIN</Button></form></>}
  </li>;
}
