import { describe, expect, it } from "vitest";
import { parseAppearance } from "@/lib/appearance";

describe("Appearance preferences", () => {
  it("restores a chosen theme and font", () => {
    expect(parseAppearance('{"theme":"aurora","font":"mono"}')).toEqual({ theme: "aurora", font: "mono" });
  });
  it("uses the original appearance for missing or damaged preferences", () => {
    expect(parseAppearance(null)).toEqual({ theme: "frost", font: "dm-sans" });
    expect(parseAppearance("broken")).toEqual({ theme: "frost", font: "dm-sans" });
  });
  it("rejects an unknown choice without discarding the valid choice", () => {
    expect(parseAppearance('{"theme":"unknown","font":"serif"}')).toEqual({ theme: "frost", font: "serif" });
  });
});