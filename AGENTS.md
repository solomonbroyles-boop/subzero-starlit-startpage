<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- The Games route initializes the user-requested Lumin SDK only after hydration and keeps its container outside React-managed children. Why: the SDK owns its catalog and game-player DOM.
- Appearance palettes and font families live in `src/styles.css`, selected through root data attributes; the canvas observes palette changes. Why: settings recolor the whole site including the sky and game catalog.
- The root AppearanceProvider restores and saves browser-local appearance preferences after hydration. Why: visual choices persist without accounts and remain consistent across routes without SSR mismatches.
- Features not built yet call the shared "coming soon" notice in `src/routes/index.tsx` instead of doing nothing. Why: visitors get feedback on every button.
- The proxy browser fetches every page and file through the server route `/api/proxy` (Proxy Kit key read from the secret named in `PROXY_KEY_ENV`), and URL rewriting lives in `src/lib/proxy-rewrite.ts`. Why: the key stays on the server and rewriting stays testable.
- Proxied responses always carry the `sandbox` CSP and the frame keeps its `sandbox` attribute without `allow-same-origin`. Why: third-party scripts must never run with this site's origin.
- Requests to the search engine's hosts go out under a fixed list of common browser names in `src/routes/api/proxy.ts`, retried in turn on its 202 block page. Why: the engine blocks by browser name, not by visitor.
