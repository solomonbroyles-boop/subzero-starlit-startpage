import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { APPEARANCE_KEY, DEFAULT_APPEARANCE, parseAppearance, type Appearance, type FontId, type ThemeId } from "@/lib/appearance";

type AppearanceContextValue = Appearance & {
  setTheme: (theme: ThemeId) => void;
  setFont: (font: FontId) => void;
};
const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState<Appearance>(DEFAULT_APPEARANCE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setAppearance(parseAppearance(localStorage.getItem(APPEARANCE_KEY))); } catch { /* Storage may be disabled. */ }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key === APPEARANCE_KEY) setAppearance(parseAppearance(event.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset["theme"] = appearance.theme;
    document.documentElement.dataset["font"] = appearance.font;
    try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance)); } catch { /* Keep choices active for this visit. */ }
  }, [appearance, ready]);

  return (
    <AppearanceContext.Provider value={{ ...appearance, setTheme: (theme) => setAppearance((value) => ({ ...value, theme })), setFont: (font) => setAppearance((value) => ({ ...value, font })) }}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error("Appearance settings require AppearanceProvider");
  return value;
}