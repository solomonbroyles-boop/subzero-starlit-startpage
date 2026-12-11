import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { LuminGames } from "@/components/LuminGames";
import { MoviesWindow } from "@/components/MoviesWindow";
import { NightSky } from "@/components/NightSky";
import { SubzeroSidebar } from "@/components/SubzeroSidebar";

const DESCRIPTION = "Play the Lumin games collection on Subzero.";

export const Route = createFileRoute("/games")({
  head: () => ({
    meta: [
      { title: "Games | Subzero" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Games | Subzero" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GamesPage,
});

function GamesPage() {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [moviesOpen, setMoviesOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  return (
    <div className="relative min-h-dvh bg-background font-sans text-foreground">
      <NightSky />
      <SubzeroSidebar
        open={open}
        onToggle={() => setOpen((value) => !value)}
        activePage="games"
        onMovies={() => setMoviesOpen(true)}
        onPlaceholder={(label) => {
          setNotice(`${label} is coming soon`);
          window.clearTimeout(timer.current);
          timer.current = setTimeout(() => setNotice(""), 2600);
        }}
      />
      <main className="relative z-10 min-h-dvh py-8 pr-4 pl-18 sm:pr-8 sm:pl-22">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 border-b border-border pb-6">
            <p className="text-glow text-lg font-light uppercase">Subzero</p>
            <h1 className="mt-2 text-3xl font-medium">Games</h1>
          </header>
          <LuminGames />
        </div>
      </main>
      <MoviesWindow open={moviesOpen} onOpenChange={setMoviesOpen} />
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
        {notice ? <p className="rounded-full border border-border bg-card px-4 py-2 text-sm shadow-lg">{notice}</p> : null}
      </div>
    </div>
  );
}