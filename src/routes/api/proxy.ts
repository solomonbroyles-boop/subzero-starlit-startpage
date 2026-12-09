import { createFileRoute } from "@tanstack/react-router";

import { FORM_TARGET_PARAM, rewriteCss, rewriteHtml } from "@/lib/proxy-rewrite";

// Name of the saved secret that holds the Proxy Kit key.
const PROXY_KEY_ENV = "LOGO_DEV_PUBLISHABLE_KEY";
const PROXY_API = "https://studykit.win/api/v1/fetch";
const FORWARDED = ["accept", "accept-language", "content-type", "user-agent"];

// Common browser names tried in turn for searches (see handle).
const SEARCH_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
];

// Fetched pages are served sandboxed, so their scripts never run with this site's own origin.
const SANDBOX = "sandbox allow-scripts allow-forms allow-popups";

function notice(status: number, title: string, detail: string): Response {
  const html = `<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#070b16;color:#dbeafe;font-family:system-ui,sans-serif;text-align:center">
<div style="max-width:28rem;padding:2rem"><h1 style="font-weight:300;font-size:1.5rem">${title}</h1><p style="color:#93a4c0">${detail}</p></div>`;
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy": SANDBOX,
    },
  });
}

function targetFrom(requestUrl: URL): string | null {
  const formTarget = requestUrl.searchParams.get(FORM_TARGET_PARAM);
  try {
    let target: URL;
    if (formTarget) {
      target = new URL(formTarget);
      for (const [name, value] of requestUrl.searchParams) {
        if (name !== FORM_TARGET_PARAM) target.searchParams.append(name, value);
      }
    } else {
      target = new URL(requestUrl.searchParams.get("url") ?? "");
    }
    return target.protocol === "http:" || target.protocol === "https:" ? target.href : null;
  } catch {
    return null;
  }
}

async function handle(request: Request): Promise<Response> {
  const key = process.env[PROXY_KEY_ENV];
  if (!key) {
    return notice(503, "Browser not connected yet", "The proxy browser is waiting for its key.");
  }

  const target = targetFrom(new URL(request.url));
  if (!target) {
    return notice(400, "That address doesn't look right", "Check the address and try again.");
  }

  const headers = new Headers({ authorization: `Bearer ${key}` });
  for (const name of FORWARDED) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  // DuckDuckGo blocks by browser name: unusual ones get a picture puzzle after a few searches,
  // so its requests go out under a common browser name, and a blocked one is retried under the next.
  const isSearch = /(^|\.)duckduckgo\.com$/i.test(new URL(target).hostname);
  if (isSearch && !headers.has("accept-language")) headers.set("accept-language", "en-US,en;q=0.9");
  const agents = isSearch ? SEARCH_AGENTS : [null];
  const body = request.method === "POST" ? await request.arrayBuffer() : null;

  let upstream: Response | undefined;
  try {
    for (const agent of agents) {
      if (agent) headers.set("user-agent", agent);
      upstream = await fetch(`${PROXY_API}?url=${encodeURIComponent(target)}`, {
        method: request.method,
        headers,
        body,
      });
      if (!(isSearch && upstream.status === 202)) break;
      console.warn("search blocked, retrying under another browser name");
      await upstream.body?.cancel();
    }
  } catch (error) {
    console.error("proxy fetch failed", error);
    return notice(502, "Couldn't reach that site", "Try again in a moment.");
  }
  if (!upstream) return notice(502, "Couldn't reach that site", "Try again in a moment.");

  const finalUrl = upstream.headers.get("x-pk-final-url");
  const type = upstream.headers.get("content-type") ?? "";

  // Without a final address the answer came from the proxy service itself, not from the site.
  if (!finalUrl && upstream.status >= 400) {
    const code = await upstream
      .json()
      .then((body: { error?: { code?: string } }) => body.error?.code ?? "")
      .catch(() => "");
    console.error("proxy service error", upstream.status, code);
    if (upstream.status === 401) {
      return notice(502, "Browser key not accepted", "The proxy service rejected the saved key.");
    }
    if (upstream.status === 403) {
      return notice(403, "That address is blocked", "Private network addresses can't be opened.");
    }
    if (upstream.status === 429) {
      return notice(429, "Too many pages at once", "Wait a moment and try again.");
    }
    return notice(502, "Couldn't open that site", "It didn't answer, or the address is wrong.");
  }

  // DuckDuckGo answers 202 with a picture puzzle after a burst of searches; it can't be solved here.
  if (isSearch && upstream.status === 202) {
    return notice(
      503,
      "DuckDuckGo is taking a short break",
      "Too many searches came in at once. Try again in a minute or two.",
    );
  }

  const out = new Headers({
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "content-security-policy": SANDBOX,
    "x-content-type-options": "nosniff",
  });
  if (type) out.set("content-type", type);
  const base = finalUrl ?? target;

  if (/text\/html|application\/xhtml/i.test(type)) {
    return new Response(rewriteHtml(await upstream.text(), base), {
      status: upstream.status,
      headers: out,
    });
  }
  if (/text\/css/i.test(type)) {
    return new Response(rewriteCss(await upstream.text(), base), {
      status: upstream.status,
      headers: out,
    });
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export const Route = createFileRoute("/api/proxy")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
      POST: ({ request }) => handle(request),
    },
  },
});
