// Pure helpers for the proxy browser: turning what a visitor types into an address,
// and rewriting a fetched page so its links and files keep loading through /api/proxy.

export const PROXY_PATH = "/api/proxy";
export const FORM_TARGET_PARAM = "__pk_target";
const SEARCH_URL = "https://html.duckduckgo.com/html/?q=";

export function proxyUrl(absolute: string): string {
  return `${PROXY_PATH}?url=${encodeURIComponent(absolute)}`;
}

/** A typed web address becomes that address; anything else becomes a web search. */
export function addressFromInput(input: string): string {
  const text = input.trim();
  if (/^https?:\/\//i.test(text)) return text;
  if (!/\s/.test(text) && /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#].*)?$/.test(text)) {
    return `https://${text}`;
  }
  return SEARCH_URL + encodeURIComponent(text);
}

const SKIP = /^(#|data:|javascript:|mailto:|tel:|blob:|about:)/i;

function decodeAttr(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'");
}

function encodeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function resolve(value: string, base: string): string | null {
  const raw = decodeAttr(value).trim();
  if (!raw || SKIP.test(raw)) return null;
  try {
    const url = new URL(raw, base);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function rewriteValue(value: string, base: string): string {
  const absolute = resolve(value, base);
  return absolute ? encodeAttr(proxyUrl(absolute)) : value;
}

export function rewriteCss(css: string, base: string): string {
  return css
    .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (match, quote: string, value: string) => {
      const absolute = resolve(value, base);
      return absolute ? `url(${quote}${proxyUrl(absolute)}${quote})` : match;
    })
    .replace(/@import\s+(['"])([^'"]+)\1/gi, (match, quote: string, value: string) => {
      const absolute = resolve(value, base);
      return absolute ? `@import ${quote}${proxyUrl(absolute)}${quote}` : match;
    });
}

// Runs inside the fetched page: tells the start page where it is, and sends the
// page's own background requests through the proxy too.
function pageScript(base: string): string {
  const b = JSON.stringify(base).replace(/</g, "\\u003c");
  return `<script>(function(){var B=${b},P=${JSON.stringify(PROXY_PATH)};
function r(u){try{if(typeof u!=="string")u=String(u);if(u.indexOf(P+"?")===0)return u;var a=new URL(u,B);if(a.protocol==="http:"||a.protocol==="https:")return P+"?url="+encodeURIComponent(a.href)}catch(e){}return u}
try{var f=window.fetch;if(f)window.fetch=function(i,o){if(typeof i==="string"||i instanceof URL)i=r(i);return f.call(this,i,o)};
var x=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){arguments[1]=r(u);return x.apply(this,arguments)}}catch(e){}
function s(){try{parent.postMessage({subzeroProxy:true,url:B,title:document.title||""},"*")}catch(e){}}
s();window.addEventListener("load",s)})();</script>`;
}

export function rewriteHtml(html: string, pageUrl: string): string {
  let base = pageUrl;
  const baseTag = /<base\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/i.exec(html);
  if (baseTag?.[1]) {
    try {
      base = new URL(decodeAttr(baseTag[1]), pageUrl).href;
    } catch {
      // keep the page's own address
    }
  }

  let out = html
    .replace(/<base\b[^>]*>/gi, "")
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi, "")
    .replace(/\s(integrity|nonce)\s*=\s*("[^"]*"|'[^']*')/gi, "");

  // Forms: a GET form drops the address's own query, so the real target travels in a hidden field.
  out = out.replace(/<form\b[^>]*>/gi, (tag) => {
    const action = /\saction\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag);
    const target = resolve(action?.[2] ?? action?.[3] ?? "", base) ?? base;
    const isPost = /\smethod\s*=\s*["']?post/i.test(tag);
    const stripped = action ? tag.replace(action[0], "") : tag;
    const newAction = isPost ? proxyUrl(target) : PROXY_PATH;
    const opened = stripped.replace(/^<form\b/i, `<form action="${encodeAttr(newAction)}"`);
    return isPost
      ? opened
      : `${opened}<input type="hidden" name="${FORM_TARGET_PARAM}" value="${encodeAttr(target)}">`;
  });

  out = out.replace(
    /(\s(?:href|src|poster|data-src)\s*=\s*)("([^"]*)"|'([^']*)')/gi,
    (_match, prefix: string, _quoted: string, dq?: string, sq?: string) =>
      `${prefix}"${rewriteValue(dq ?? sq ?? "", base)}"`,
  );

  out = out.replace(
    /(\ssrcset\s*=\s*)("([^"]*)"|'([^']*)')/gi,
    (_match, prefix: string, _quoted: string, dq?: string, sq?: string) => {
      const list = (dq ?? sq ?? "")
        .split(/,\s+/)
        .map((entry) => {
          const [url = "", ...rest] = entry.trim().split(/\s+/);
          return [rewriteValue(url, base), ...rest].join(" ");
        })
        .join(", ");
      return `${prefix}"${list}"`;
    },
  );

  out = out.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (block) => rewriteCss(block, base));

  const script = pageScript(base);
  return /<head\b[^>]*>/i.test(out)
    ? out.replace(/<head\b[^>]*>/i, (head) => head + script)
    : script + out;
}
