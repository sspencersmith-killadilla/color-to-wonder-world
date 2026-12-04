import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/hooks/use-catalog";
import { getKeepsake } from "@/lib/world.functions";

export const Route = createFileRoute("/keepsake/$id")({
  head: () => ({ meta: [
    { title: "Your Keepsake — StoryWorld Live" }, { name: "robots", content: "noindex" },
    { name: "description", content: "Save your StoryWorld character before tonight's cleanup." },
    { property: "og:title", content: "Your Keepsake — StoryWorld Live" },
    { property: "og:description", content: "A take-home drawing from the library's StoryWorld Live." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Keepsake,
});

function Keepsake() {
  const { id } = Route.useParams();
  const fetcher = useServerFn(getKeepsake);
  const { characters } = useCatalog();
  const q = useQuery({ queryKey: ["keepsake", id], queryFn: () => fetcher({ data: { id } }), retry: false });
  const k = q.data?.keepsake;
  const def = k ? characters.find((c) => c.id === k.characterId) : undefined;
  const title = k ? (k.name ? `${k.name}'s ${def?.short ?? "character"}` : `Your ${def?.short ?? "character"}`) : "";

  const save = async () => {
    if (!k) return;
    const blob = await (await fetch(k.url)).blob();
    const file = new File([blob], "storyworld-keepsake.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title }).catch(() => {}); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <PageShell title="Keepsake">
      <section className="mx-auto max-w-lg rounded-[2rem] bg-card p-6 text-center shadow-pop sm:p-8">
        {q.isPending ? <p className="py-16 text-muted-foreground">Loading your keepsake…</p>
          : !k ? (
            <>
              <h1 className="text-3xl font-bold">This keepsake has expired</h1>
              <p className="mt-3 text-muted-foreground">To protect privacy, every drawing is deleted at the end of the day. Come back and make a new one anytime!</p>
              <Button asChild size="lg" className="mt-6 min-h-12"><Link to="/">Go to StoryWorld Live</Link></Button>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
              <div className="mx-auto mt-5 aspect-square w-full max-w-sm rounded-2xl p-4" style={{ background: "linear-gradient(var(--world-sky-top), var(--world-sky))" }}>
                <img src={k.url} alt={title} className="h-full w-full object-contain" />
              </div>
              <Button size="lg" className="mt-6 min-h-14 w-full text-lg" onClick={() => void save()}><Download /> Save to my phone</Button>
              <p className="mt-3 text-sm text-muted-foreground">You can also press and hold the picture to save it. This link stops working tonight when the day's drawings are deleted.</p>
            </>
          )}
      </section>
    </PageShell>
  );
}
