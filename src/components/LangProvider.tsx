"use client";
import { createContext, useCallback, useContext, type ReactNode } from "react";
import { DEFAULT_LANG, t, type Lang, type TranslationKey } from "@/lib/translations";

// Fait connaître la langue choisie (lue par le serveur dans le cookie) à tous les composants du navigateur.
const LangContext = createContext<Lang>(DEFAULT_LANG);

export default function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

/** Fonction de traduction liée à la langue choisie : const tr = useT(); tr("nav.cart") */
export function useT(): (key: TranslationKey, vars?: Record<string, string | number>) => string {
  const lang = useLang();
  return useCallback((key: TranslationKey, vars?: Record<string, string | number>): string => t(key, vars, lang), [lang]);
}
