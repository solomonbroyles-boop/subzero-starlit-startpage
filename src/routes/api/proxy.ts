import { createFileRoute } from "@tanstack/react-router";

import { FORM_TARGET_PARAM, rewriteCss, rewriteHtml } from "@/lib/proxy-rewrite";

// Name of the saved secret that holds the Proxy Kit key.
const PROXY_KEY_ENV = "LOGO_DEV_PUBLISHABLE_KEY";
const PROXY_API = "https://studykit.win/api/v1/fetch";
const FORWARDED = ["accept", "accept-language", "content-type", "user-agent"];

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

  let upstream: Response;
  try {
    upstream = await fetch(`${PROXY_API}?url=${encodeURIComponent(target)}`, {
      method: request.method,
      headers,
      body: request.method === "POST" ? await request.arrayBuffer() : null,
    });
  } catch (error) {
    console.error("proxy fetch failed", error);
    return notice(502, "Couldn't reach that site", "Try again in a moment.");
  }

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
