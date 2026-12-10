export const THEMES = [
  { id: "frost", name: "Frost" },
  { id: "aurora", name: "Aurora" },
  { id: "rose", name: "Rose" },
  { id: "ember", name: "Ember" },
  { id: "graphite", name: "Graphite" },
] as const;

export const FONTS = [
  { id: "dm-sans", name: "DM Sans", family: '"DM Sans", sans-serif' },
  { id: "outfit", name: "Outfit", family: '"Outfit", sans-serif' },
  { id: "space", name: "Space Grotesk", family: '"Space Grotesk", sans-serif' },
  { id: "serif", name: "Lora", family: '"Lora", serif' },
  { id: "mono", name: "JetBrains Mono", family: '"JetBrains Mono", monospace' },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type FontId = (typeof FONTS)[number]["id"];
export type Appearance = { theme: ThemeId; font: FontId };
export const DEFAULT_APPEARANCE: Appearance = { theme: "frost", font: "dm-sans" };
export const APPEARANCE_KEY = "subzero-appearance";

export function parseAppearance(raw: string | null): Appearance {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object") return DEFAULT_APPEARANCE;
    const theme = "theme" in value ? THEMES.find((item) => item.id === value.theme)?.id : undefined;
    const font = "font" in value ? FONTS.find((item) => item.id === value.font)?.id : undefined;
    return { theme: theme ?? DEFAULT_APPEARANCE.theme, font: font ?? DEFAULT_APPEARANCE.font };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}