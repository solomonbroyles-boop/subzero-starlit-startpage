import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { MoviesWindow } from "@/components/MoviesWindow";
import { NightSky } from "@/components/NightSky";
import { ProxyBrowser } from "@/components/ProxyBrowser";
import { SubzeroSidebar } from "@/components/SubzeroSidebar";
import { addressFromInput } from "@/lib/proxy-rewrite";

const DESCRIPTION =
  "Subzero — a calm, icy start page for searching and jumping to your favorite sites.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Subzero" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Subzero" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SHORTCUTS = [
  { name: "YouTube", url: "https://www.youtube.com" },
  { name: "TikTok", url: "https://www.tiktok.com" },
  { name: "GeForce Now", url: "https://play.geforcenow.com" },
  { name: "Roblox", url: "https://www.roblox.com" },
  { name: "Twitch", url: "https://www.twitch.tv" },
  { name: "Snapchat", url: "https://www.snapchat.com" },
  { name: "Instagram", url: "https://www.instagram.com" },
  { name: "Discord", url: "https://discord.com/app" },
  { name: "Netflix", url: "https://www.netflix.com" },
  { name: "Spotify", url: "https://open.spotify.com" },
  { name: "Reddit", url: "https://www.reddit.com" },
  { name: "Wikipedia", url: "https://www.wikipedia.org" },
];

function formatNow() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const date = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  return `${time} · ${date}`;
}

function Index() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [clock, setClock] = useState("");
  const [notice, setNotice] = useState("");
  const [browsing, setBrowsing] = useState<string | null>(null);
  const [moviesOpen, setMoviesOpen] = useState(false);
  const noticeTimer = useRef<number | undefined>(undefined);

  // The clock depends on the visitor's time zone, so it is filled in the browser only.
  useEffect(() => {
    setClock(formatNow());
    const id = window.setInterval(() => setClock(formatNow()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  const showPlaceholder = (label: string) => {
    setNotice(`${label} is coming soon`);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 2600);
  };

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setBrowsing(addressFromInput(query));
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background font-sans text-foreground">
      <NightSky />
      <SubzeroSidebar
        open={open}
        onToggle={() => setOpen((value) => !value)}
        onPlaceholder={showPlaceholder}
        onMovies={() => setMoviesOpen(true)}
      />

      <main className="relative z-10 grid min-h-dvh place-items-center py-10 pr-4 pb-[12vh] pl-18">
        <div className="flex w-full max-w-xl flex-col items-center text-center">
          <h1 className="text-glow pl-[0.22em] text-[clamp(2.1rem,10vw,4.2rem)] leading-tight font-extralight tracking-[0.22em] uppercase">
            Subzero
          </h1>
          <p className="mt-2 min-h-7 text-base text-muted-foreground tabular-nums sm:text-lg">
            {clock}
          </p>

          <form
            onSubmit={onSearch}
            role="search"
            className="mt-8 flex w-full items-center gap-2 rounded-full border border-border bg-card/80 py-1.5 pr-1.5 pl-5 backdrop-blur-md transition-[border-color,box-shadow] focus-within:border-primary/50 focus-within:shadow-[0_0_24px_color-mix(in_oklab,var(--glow)_22%,transparent)] hover:border-primary/40"
          >
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search or enter a web address"
              placeholder="Search or enter a web address"
              autoComplete="off"
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground outline-hidden placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              aria-label="Go"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[filter] hover:brightness-110"
            >
              <ArrowRight className="size-5" />
            </button>
          </form>

          <ul className="mt-6 grid w-full grid-cols-3 gap-2.5 sm:grid-cols-6">
            {SHORTCUTS.map((site) => (
              <li key={site.name} className="min-w-0">
                <button
                  type="button"
                  onClick={() => setBrowsing(site.url)}
                  className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl border border-border bg-card/60 px-1 py-3 backdrop-blur-sm transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-9 place-items-center rounded-lg bg-secondary text-base font-semibold text-primary"
                  >
                    {site.name.charAt(0)}
                  </span>
                  <span className="w-full truncate px-1 text-xs text-muted-foreground">
                    {site.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>

      {browsing ? <ProxyBrowser address={browsing} onClose={() => setBrowsing(null)} /> : null}
      <MoviesWindow open={moviesOpen} onOpenChange={setMoviesOpen} />

      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4"
      >
        {notice ? (
          <p className="rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground shadow-lg">
            {notice}
          </p>
        ) : null}
      </div>
    </div>
  );
}
