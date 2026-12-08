import { RotateCw, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { addressFromInput, proxyUrl } from "@/lib/proxy-rewrite";

type Props = {
  /** The address to open first. */
  address: string;
  onClose: () => void;
};

const barButton =
  "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

export function ProxyBrowser({ address, onClose }: Props) {
  const [current, setCurrent] = useState(address);
  const [field, setField] = useState(address);
  const [reloads, setReloads] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setCurrent(address);
    setField(address);
  }, [address]);

  // The page inside the frame reports its real address as the visitor clicks around.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const data = event.data as { subzeroProxy?: unknown; url?: unknown } | null;
      if (data?.subzeroProxy === true && typeof data.url === "string") setField(data.url);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const onGo = (event: FormEvent) => {
    event.preventDefault();
    if (!field.trim()) return;
    const next = addressFromInput(field);
    setCurrent(next);
    setField(next);
    setReloads((n) => n + 1);
  };

  return (
    <section
      aria-label="Browser"
      className="fixed inset-y-0 right-0 left-14 z-10 flex flex-col bg-background"
    >
      <form
        onSubmit={onGo}
        className="flex items-center gap-1.5 border-b border-border bg-card/90 px-2 py-1.5 backdrop-blur-md"
      >
        <button type="button" onClick={onClose} aria-label="Close browser" className={barButton}>
          <X className="size-4.5" />
        </button>
        <button
          type="button"
          onClick={() => setReloads((n) => n + 1)}
          aria-label="Reload"
          className={barButton}
        >
          <RotateCw className="size-4" />
        </button>
        <input
          value={field}
          onChange={(event) => setField(event.target.value)}
          aria-label="Search or enter a web address"
          autoComplete="off"
          spellCheck={false}
          className="h-9 min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 text-sm text-foreground outline-hidden focus:border-primary/50"
        />
      </form>
      <iframe
        ref={frame}
        key={`${current}#${reloads}`}
        src={proxyUrl(current)}
        title="Browser page"
        sandbox="allow-scripts allow-forms allow-popups"
        referrerPolicy="no-referrer"
        className="min-h-0 w-full flex-1 border-0 bg-white"
      />
    </section>
  );
}
