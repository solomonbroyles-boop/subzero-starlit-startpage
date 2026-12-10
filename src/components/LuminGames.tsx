import { useEffect, useRef, useState } from "react";
import { LoaderCircle, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";

type LuminSdk = {
  init: (options: { container: string; theme: "dark" }) => Promise<unknown> | unknown;
};

export function LuminGames() {
  const container = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let cancelled = false;
    setStatus("loading");
    const timeout = window.setTimeout(() => {
      if (!cancelled) setStatus("error");
    }, 30_000);
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/gh/luminsdk/script@latest/lumin.min.js";
    script.async = true;
    const fail = () => {
      if (cancelled) return;
      window.clearTimeout(timeout);
      setStatus("error");
    };
    script.onerror = fail;
    script.onload = async () => {
      if (cancelled) return;
      const sdk = (window as Window & { Lumin?: LuminSdk }).Lumin;
      if (!sdk) return fail();
      try {
        await sdk.init({ container: "#games", theme: "dark" });
        if (cancelled) return;
        window.clearTimeout(timeout);
        setStatus("ready");
      } catch {
        fail();
      }
    };
    document.body.appendChild(script);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      script.remove();
      element.replaceChildren();
    };
  }, [attempt]);

  return (
    <>
      {status === "loading" ? (
        <div role="status" className="flex items-center gap-2 py-6 text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
          Loading games…
        </div>
      ) : null}
      {status === "error" ? (
        <div role="alert" className="flex flex-wrap items-center gap-4 py-6">
          <p className="text-muted-foreground">The games couldn’t load. Please try again.</p>
          <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>
            <RotateCw /> Try again
          </Button>
        </div>
      ) : null}
      <div id="games" ref={container} className="min-h-96 w-full min-w-0" />
    </>
  );
}