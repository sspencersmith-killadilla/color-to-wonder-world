import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function PageShell({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="min-h-screen bg-hero">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 print:hidden">
        <Link to="/" className="flex min-h-12 items-center gap-2 font-display text-2xl font-bold text-foreground">
          <span aria-hidden className="text-3xl">🌈</span> StoryWorld <span className="text-secondary">Live</span>
        </Link>
        <nav className="flex items-center gap-3">
          {title && <span className="hidden font-display text-lg text-muted-foreground md:block">{title}</span>}
          <Link to="/get-started" className="flex min-h-12 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-pop">Set up your library</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-16">{children}</main>
    </div>
  );
}
