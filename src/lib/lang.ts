import { cookies } from "next/headers";
import { LANG_COOKIE, normalizeLang, type Lang } from "@/lib/translations";

/** Langue choisie par le visiteur (cookie), lue côté serveur. À utiliser dans les pages et composants serveur. */
export function getLang(): Lang {
  try {
    return normalizeLang(cookies().get(LANG_COOKIE)?.value);
  } catch {
    return "fr";
  }
}
