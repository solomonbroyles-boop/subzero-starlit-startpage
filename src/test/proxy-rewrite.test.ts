import { describe, expect, it } from "vitest";

import { addressFromInput, proxyUrl, rewriteCss, rewriteHtml } from "@/lib/proxy-rewrite";

describe("addressFromInput", () => {
  it("keeps full addresses and completes bare ones", () => {
    expect(addressFromInput("https://example.com/a")).toBe("https://example.com/a");
    expect(addressFromInput(" example.com ")).toBe("https://example.com");
  });
  it("turns anything else into a search", () => {
    expect(addressFromInput("ice cream")).toBe("https://html.duckduckgo.com/html/?q=ice%20cream");
    expect(addressFromInput("subzero")).toContain("?q=subzero");
  });
});

describe("rewriteHtml", () => {
  const base = "https://site.test/dir/page.html";
  it("sends links and files through the proxy", () => {
    const out = rewriteHtml(
      `<head></head><a href="/x?a=1&amp;b=2">x</a><img src='pic.png'><a href="#top">t</a>`,
      base,
    );
    expect(out).toContain(
      `href="${proxyUrl("https://site.test/x?a=1&b=2").replace(/&/g, "&amp;")}"`,
    );
    expect(out).toContain(`src="${proxyUrl("https://site.test/dir/pic.png")}"`);
    expect(out).toContain(`href="#top"`);
  });
  it("keeps the target of a search form", () => {
    const out = rewriteHtml(`<form action="/search"><input name="q"></form>`, base);
    expect(out).toContain(`<form action="/api/proxy">`);
    expect(out).toContain(`name="__pk_target" value="https://site.test/search"`);
  });
  it("rewrites css urls", () => {
    expect(rewriteCss(`a{background:url("../i.png")}`, base)).toBe(
      `a{background:url("${proxyUrl("https://site.test/i.png")}")}`,
    );
  });
});
