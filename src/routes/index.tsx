import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site/PageShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StoryWorld Live — Color, scan, and watch it come alive" },
      { name: "description", content: "Color a printed sheet, scan it on the library tablet, and see your character join the animated world on the big screen." },
      { property: "og:title", content: "StoryWorld Live" },
      { property: "og:description", content: "Color a sheet, scan it, and watch your character come alive on the big screen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const CARDS = [
  { to: "/scan" as const, emoji: "📸", title: "Scan Your Drawing", text: "Snap a photo of your colored sheet and send it into the world.", tone: "bg-secondary text-secondary-foreground" },
  { to: "/templates" as const, emoji: "🖍️", title: "Print Coloring Sheets", text: "Fish, rockets, planets, birds, knights, princesses and dragons.", tone: "bg-accent text-accent-foreground" },
  { to: "/world" as const, emoji: "🏰", title: "Watch the Live World", text: "See everyone's characters swim, fly and march together.", tone: "bg-primary text-primary-foreground" },
];

function Home() {
  return (
    <PageShell>
      <section className="py-8 text-center sm:py-14">
        <h1 className="text-5xl font-bold leading-tight text-foreground sm:text-7xl">
          Your drawing <span className="text-secondary">comes to life!</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground sm:text-xl">
          Color a sheet, scan it, and watch your character join the ocean, the sky, outer space or the castle kingdom on the big screen.
        </p>
      </section>
      <section className="grid gap-6 md:grid-cols-3">
        {CARDS.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className={`group flex min-h-64 flex-col justify-between rounded-[2rem] p-7 shadow-pop transition-transform duration-200 hover:-translate-y-1 active:translate-y-0 ${c.tone}`}
          >
            <span aria-hidden className="text-6xl transition-transform duration-300 group-hover:scale-110">{c.emoji}</span>
            <span>
              <span className="block font-display text-3xl font-bold">{c.title}</span>
              <span className="mt-2 block text-base opacity-90">{c.text}</span>
            </span>
          </Link>
        ))}
      </section>
      <footer className="mt-16 flex justify-center text-sm text-muted-foreground">
        <Link to="/staff" className="inline-flex min-h-12 items-center px-4 underline-offset-4 hover:underline">Staff</Link>
      </footer>
    </PageShell>
  );
}
