import { markPrefsChanged } from "@/lib/prefs";

// Thème d'affichage (sombre / clair / automatique) : règles partagées par le bouton flottant et la page Paramètres.
export type ThemeChoice = "dark" | "light" | "system";
export const THEME_KEY = "kddf-theme";
export const THEME_EVENT = "kddf-theme-change";

export function resolveTheme(c: ThemeChoice): "dark" | "light" {
  if (c === "system") return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  return c;
}

export function readTheme(): ThemeChoice | null {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "dark" || v === "light" || v === "system" ? v : null;
  } catch {
    return null;
  }
}

/** Applique le thème tout de suite, le mémorise dans le navigateur et prévient les autres boutons de thème de la page. */
export function applyTheme(c: ThemeChoice, fromSync = false): void {
  document.documentElement.setAttribute("data-theme", resolveTheme(c));
  try {
    window.localStorage.setItem(THEME_KEY, c);
  } catch {
    /* navigateur qui bloque le stockage : le choix vaut pour cette page seulement */
  }
  window.dispatchEvent(new Event(THEME_EVENT));
  if (!fromSync) markPrefsChanged(); // choix de la personne : à répercuter sur ses autres appareils
}
