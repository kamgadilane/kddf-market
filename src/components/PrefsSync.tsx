"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { useLang } from "@/components/LangProvider";
import { createClient } from "@/lib/supabase/client";
import { MODE_KEY, readMode, writeMode, type AlertMode } from "@/lib/notifySound";
import { PREFS_DIRTY_EVENT, readPrefsTs, writePrefsTs } from "@/lib/prefs";
import { applyTheme, readTheme, type ThemeChoice } from "@/lib/theme";
import { LANG_COOKIE, normalizeLang, type Lang } from "@/lib/translations";

interface ServerPrefs {
  theme: ThemeChoice | null;
  lang: Lang | null;
  notif_mode: AlertMode | null;
  updated_at: string;
}

function readLangCookie(): Lang | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=([^;]*)`));
  return m ? normalizeLang(decodeURIComponent(m[1])) : null;
}

/**
 * Synchronise thème, langue et son des notifications avec le compte connecté.
 * - au chargement, au retour sur l'onglet et toutes les 2 minutes : on compare l'heure du dernier changement local
 *   à celle du serveur ; le plus récent gagne (le serveur est appliqué ici, ou ce téléphone est envoyé au serveur) ;
 * - dès que la personne change un réglage : envoi au serveur après une courte pause.
 * Sans compte connecté, ou si le serveur n'a pas encore la table (SQL non lancé), ce composant ne fait rien.
 */
export default function PrefsSync() {
  const router = useRouter();
  const lang = useLang();
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;
  const busy = useRef(false);
  const timer = useRef<number | null>(null);

  const push = useCallback(async (): Promise<void> => {
    const db = createClient();
    const theme = readTheme();
    // Seuls les réglages réellement choisis sur cet appareil sont envoyés : les autres gardent la valeur du compte
    let mode: AlertMode | null = null;
    try {
      mode = window.localStorage.getItem(MODE_KEY) === null ? null : readMode();
    } catch {
      mode = null;
    }
    const { data, error } = await db.rpc("save_my_preferences", { p_theme: theme, p_lang: readLangCookie(), p_notif: mode });
    if (!error && typeof data === "string") writePrefsTs(new Date(data).getTime());
  }, []);

  const check = useCallback(async (): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    try {
      const db = createClient();
      const { data: u } = await db.auth.getUser();
      if (!u.user) return;
      const { data, error } = await db.rpc("get_my_preferences");
      if (error) return;
      const server = (data ?? null) as ServerPrefs | null;
      const localTs = readPrefsTs();
      if (server === null) {
        // Rien sur le serveur : on n'envoie que si la personne a déjà fait un choix sur cet appareil
        if (localTs > 0) await push();
        return;
      }
      const serverTs = new Date(server.updated_at).getTime();
      if (localTs > serverTs) {
        await push();
        return;
      }
      if (server.theme && server.theme !== readTheme()) applyTheme(server.theme, true);
      if (server.notif_mode && server.notif_mode !== readMode()) writeMode(server.notif_mode, true);
      writePrefsTs(serverTs);
      if (server.lang && server.lang !== (readLangCookie() ?? langRef.current)) {
        document.cookie = `${LANG_COOKIE}=${server.lang}; Path=/; Max-Age=31536000; SameSite=Lax`;
        router.refresh();
      }
    } catch {
      /* hors ligne ou table absente : on réessaiera */
    } finally {
      busy.current = false;
    }
  }, [push, router]);

  useEffect(() => {
    void check();
    const onDirty = (): void => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        void createClient().auth.getUser().then(({ data }) => {
          if (data.user) void push().catch(() => undefined);
        });
      }, 700);
    };
    const onVisible = (): void => {
      if (document.visibilityState === "visible") void check();
    };
    window.addEventListener(PREFS_DIRTY_EVENT, onDirty);
    document.addEventListener("visibilitychange", onVisible);
    const tick = window.setInterval(onVisible, 120000);
    return () => {
      window.removeEventListener(PREFS_DIRTY_EVENT, onDirty);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(tick);
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [check, push]);

  return null;
}
