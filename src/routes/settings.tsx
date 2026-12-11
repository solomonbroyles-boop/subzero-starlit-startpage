import { createFileRoute } from "@tanstack/react-router";
import { Check, Palette, Type } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppearance } from "@/components/AppearanceProvider";
import { MoviesWindow } from "@/components/MoviesWindow";
import { NightSky } from "@/components/NightSky";
import { SubzeroSidebar } from "@/components/SubzeroSidebar";
import { Button } from "@/components/ui/button";
import { FONTS, THEMES } from "@/lib/appearance";

const DESCRIPTION = "Choose your Subzero theme and font in appearance settings.";
export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [
    { title: "Settings | Subzero" },
    { name: "description", content: DESCRIPTION },
    { property: "og:title", content: "Settings | Subzero" },
    { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [moviesOpen, setMoviesOpen] = useState(false);
  const { theme, font, setTheme, setFont } = useAppearance();
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <div className="relative min-h-dvh bg-background font-sans text-foreground">
      <NightSky />
      <SubzeroSidebar open={open} onToggle={() => setOpen((value) => !value)} activePage="settings" onPlaceholder={(label) => setNotice(`${label} is coming soon`)} onMovies={() => setMoviesOpen(true)} />
      <main className="relative z-10 min-h-dvh py-8 pr-4 pl-18 sm:pr-8 sm:pl-22">
        <div className="mx-auto max-w-4xl">
          <header className="border-b border-border pb-6">
            <p className="text-glow text-lg font-light uppercase">Subzero</p>
            <h1 className="mt-2 text-3xl font-medium">Settings</h1>
          </header>
          <section className="border-b border-border py-7" aria-labelledby="themes-heading">
            <h2 id="themes-heading" className="mb-5 flex items-center gap-2 text-lg font-medium"><Palette className="size-5 text-primary" />Theme</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {THEMES.map((item) => (
                <Button key={item.id} variant="outline" aria-label={`${item.name} theme`} aria-pressed={theme === item.id} onClick={() => setTheme(item.id)} className={`h-auto min-w-0 flex-col gap-0 overflow-hidden rounded-lg p-0 ${theme === item.id ? "border-primary ring-1 ring-primary" : "border-border"}`}>
                  <span data-theme={item.id} className="theme-preview flex h-24 w-full items-center justify-center bg-background">
                    <span className="text-glow text-xl font-light">Aa</span>
                  </span>
                  <span className="flex h-11 w-full items-center justify-between gap-2 px-3 text-sm">{item.name}<Check aria-hidden="true" className={`size-4 shrink-0 text-primary ${theme === item.id ? "visible" : "invisible"}`} /></span>
                </Button>
              ))}
            </div>
          </section>
          <section className="py-7" aria-labelledby="fonts-heading">
            <h2 id="fonts-heading" className="mb-5 flex items-center gap-2 text-lg font-medium"><Type className="size-5 text-primary" />Font</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {FONTS.map((item) => (
                <Button key={item.id} variant="outline" aria-label={`${item.name} font`} aria-pressed={font === item.id} onClick={() => setFont(item.id)} className={`h-auto min-h-24 min-w-0 justify-between rounded-lg px-4 py-4 ${font === item.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card/70"}`}>
                  <span data-font={item.id} className="min-w-0 text-left font-sans">
                    <span className="block text-xs text-muted-foreground">{item.name}</span>
                    <span className="mt-1 block text-xl font-normal">Subzero</span>
                  </span>
                  <Check aria-hidden="true" className={`size-4 shrink-0 text-primary ${font === item.id ? "visible" : "invisible"}`} />
                </Button>
              ))}
            </div>
          </section>
        </div>
      </main>
      <MoviesWindow open={moviesOpen} onOpenChange={setMoviesOpen} />
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
        {notice ? <p className="rounded-full border border-border bg-card px-4 py-2 text-sm">{notice}</p> : null}
      </div>
    </div>
  );
}