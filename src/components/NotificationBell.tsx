"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import { useShownAt } from "@/lib/useShownAt";
import { useT } from "@/components/LangProvider";
import { alertUser, MODE_EVENT, readMode, unlockAudio, writeMode, type AlertMode } from "@/lib/notifySound";
import { enablePush, PUSH_EVENT, readPushState, syncSilent, type PushState } from "@/lib/pushClient";

interface Notice {
  id: string;
  title: string;
  body: string;
  link: string | null;
  created_at: string;
  is_read: boolean;
  kind?: "annonce" | "perso";
}

function ago(iso: string): string {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `il y a ${Math.floor(s / 86400)} j`;
  return new Date(iso).toLocaleDateString("fr-FR");
}

/** Cloche de notification : les annonces de KDDF Market (messages de l'administrateur). Visible pour les personnes connectées. */
export default function NotificationBell({ variant }: { variant: "desktop" | "mobile" }) {
  const shown = useShownAt(variant);
  const tr = useT();
  const [unread, setUnread] = useState(0);
  const [mode, setMode] = useState<AlertMode>("sound");
  const [ring, setRing] = useState(false);
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const [pushState, setPushState] = useState<PushState | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const prevUnread = useRef<number | null>(null);
  const openRef = useRef(false);
  const [items, setItems] = useState<Notice[] | null>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Une nouvelle notification vient d'arriver : cloche qui sonne (sauf mode silencieux), cloche qui s'agite, bandeau avec le message
  const onNew = useCallback(async () => {
    alertUser();
    setRing(true);
    window.setTimeout(() => setRing(false), 3500);
    if (openRef.current) return;
    try {
      const { data } = await createClient().rpc("my_notifications", { p_limit: 1 });
      const last = Array.isArray(data) ? (data[0] as Notice | undefined) : undefined;
      if (last) {
        setToast({ title: last.title, body: last.body });
        window.setTimeout(() => setToast(null), 6000);
      }
    } catch {
      /* le bandeau est un plus : le point rouge suffit */
    }
  }, []);

  // Alertes « produit invisible » : créées dans la base (au plus toutes les 20 minutes par appareil) puis comptées comme toutes les notifications
  const syncAlerts = useCallback(async (): Promise<void> => {
    try {
      const supabase = createClient();
      const { data: sess } = await supabase.auth.getSession();
      const key = `kddf-inact-sync-${sess.session?.user.id ?? "x"}`;
      const last = Number(localStorage.getItem(key) ?? "0");
      if (Date.now() - last < 20 * 60 * 1000) return;
      localStorage.setItem(key, String(Date.now()));
      await supabase.rpc("sync_inactivity_notifications");
    } catch {
      /* hors ligne, ou mise à jour SQL pas encore faite : les autres notifications continuent de fonctionner */
    }
  }, []);

  const refreshCount = useCallback(async () => {
    try {
      const { data, error } = await createClient().rpc("my_unread_notifications");
      if (!error && typeof data === "number") {
        // Le tout premier chargement ne sonne pas : seules les NOUVELLES notifications sonnent
        if (prevUnread.current !== null && data > prevUnread.current) void onNew();
        prevUnread.current = data;
        setUnread(data);
      }
    } catch {
      /* hors ligne : on garde la valeur précédente */
    }
  }, [onNew]);

  // Compteur au chargement, toutes les 45 secondes, au retour sur l'onglet et dès que le serveur envoie une alerte (service worker)
  useEffect(() => {
    if (!shown) return;
    void syncAlerts().then(refreshCount);
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void syncAlerts().then(refreshCount); }, 45000);
    const onVisible = () => { if (document.visibilityState === "visible") void syncAlerts().then(refreshCount); };
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: unknown } | null;
      if (d && d.type === "kddf-push") void refreshCount();
    };
    document.addEventListener("visibilitychange", onVisible);
    if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", onMessage);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, [refreshCount, syncAlerts, shown]);

  // Mode d'alerte (son / silencieux) et état des alertes « site fermé » de cet appareil
  useEffect(() => {
    if (!shown) return;
    setMode(readMode());
    const onMode = (): void => setMode(readMode());
    const loadPush = (): void => { void readPushState().then(setPushState).catch(() => setPushState(null)); };
    loadPush();
    window.addEventListener(MODE_EVENT, onMode);
    window.addEventListener(PUSH_EVENT, loadPush);
    return () => {
      window.removeEventListener(MODE_EVENT, onMode);
      window.removeEventListener(PUSH_EVENT, loadPush);
    };
  }, [shown]);

  function toggleMode(): void {
    const next: AlertMode = mode === "sound" ? "silent" : "sound";
    unlockAudio();
    writeMode(next);
    if (next === "sound") alertUser(); // petit essai pour entendre la cloche
    void syncSilent().catch(() => undefined);
  }

  async function turnOnPush(): Promise<void> {
    setPushBusy(true);
    try { setPushState(await enablePush()); } catch { /* l'état reste « off » : la personne peut réessayer */ } finally { setPushBusy(false); }
  }

  async function openPanel(): Promise<void> {
    setOpen(true);
    openRef.current = true;
    setToast(null);
    setFailed(false);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("my_notifications", { p_limit: 30 });
      if (error) throw new Error(error.message);
      setItems(Array.isArray(data) ? (data as Notice[]) : []);
      // Ouvrir la cloche = tout est lu (les annonces restent affichées avec leur ancien statut jusqu'à la prochaine ouverture)
      await supabase.rpc("mark_notifications_read");
      setUnread(0);
      prevUnread.current = 0;
    } catch {
      setFailed(true);
      setItems([]);
    }
  }

  function closePanel(): void {
    setOpen(false);
    openRef.current = false;
    setItems((cur) => (cur ? cur.map((n) => ({ ...n, is_read: true })) : cur));
    buttonRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closePanel(); };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? closePanel() : void openPanel())}
        aria-label={unread > 0 ? `Notifications : ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`btn-ghost relative flex h-11 w-11 items-center justify-center !p-0 xl:h-auto xl:w-auto xl:!px-3 xl:!py-2${ring ? " bell-ring" : ""}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[60]">
          <button type="button" aria-label="Fermer les notifications" tabIndex={-1} onClick={closePanel} className="absolute inset-0 h-full w-full cursor-default bg-black/50 backdrop-blur-[2px]" />
          <section role="dialog" aria-modal="true" aria-label="Notifications" className="menu-drawer absolute inset-x-3 top-3 mx-auto flex max-h-[80dvh] max-w-md flex-col overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-2xl sm:left-auto sm:right-6 sm:top-16 sm:mx-0 sm:w-[24rem]">
            <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="font-display text-base font-bold text-white">Notifications</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMode}
                  aria-pressed={mode === "silent"}
                  aria-label={mode === "silent" ? tr("bell.unmute") : tr("bell.mute")}
                  title={mode === "silent" ? tr("bell.unmute") : tr("bell.mute")}
                  className="btn-ghost !min-h-[36px] !px-3 !py-1.5 text-base"
                >
                  <span aria-hidden="true">{mode === "silent" ? "🔕" : "🔔"}</span>
                </button>
                <button type="button" onClick={closePanel} className="btn-ghost !min-h-[36px] !px-3 !py-1.5 text-xs">Fermer</button>
              </div>
            </header>
            <div className="overflow-y-auto">
              {items === null && <p className="px-4 py-8 text-center text-sm text-zinc-400">Chargement…</p>}
              {failed && <p role="alert" className="px-4 py-8 text-center text-sm text-red-300">Impossible de charger les notifications pour le moment. Vérifiez votre connexion puis réessayez.</p>}
              {items !== null && !failed && items.length === 0 && (
                <p className="px-4 py-10 text-center text-sm text-zinc-400"><span aria-hidden="true" className="mb-2 block text-2xl">🔔</span>Aucune notification pour le moment.<br />Vos ventes, retraits et les messages de KDDF Market apparaîtront ici.</p>
              )}
              {items !== null && items.length > 0 && (
                <ul className="divide-y divide-white/5">
                  {items.map((n) => {
                    const inner = (
                      <>
                        <span className="flex items-start gap-2">
                          {!n.is_read && <span aria-label="Nouveau" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-volt" />}
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-white">{n.title}</span>
                            <span className="mt-0.5 block whitespace-pre-line break-words text-sm text-zinc-300">{n.body}</span>
                            <span className="mt-1 block text-xs text-zinc-500">{ago(n.created_at)}{n.link ? " · Ouvrir ›" : ""}</span>
                          </span>
                        </span>
                      </>
                    );
                    const cls = `block px-4 py-3 transition ${n.is_read ? "" : "bg-volt/5"} ${n.link ? "hover:bg-white/5" : ""}`;
                    return (
                      <li key={n.id}>
                        {n.link === null ? (
                          <div className={cls}>{inner}</div>
                        ) : n.link.startsWith("/") ? (
                          <Link href={n.link} onClick={closePanel} className={cls}>{inner}</Link>
                        ) : (
                          <a href={n.link} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {(pushState === "off" || pushState === "on" || pushState === "blocked") && (
              <footer className="border-t border-white/10 px-4 py-3 text-xs">
                {pushState === "off" && (
                  <button type="button" onClick={() => void turnOnPush()} disabled={pushBusy} className="btn-ghost !min-h-[40px] w-full !justify-center !py-2 text-xs">
                    {pushBusy ? tr("notif.working") : tr("bell.enablePush")}
                  </button>
                )}
                {pushState === "blocked" && <p className="text-amber-300">{tr("notif.blocked")}</p>}
                <Link href="/parametres#set-notifications" onClick={closePanel} className="mt-2 block text-center text-zinc-400 underline hover:text-white">{tr("notif.title")} · {tr("settings.title")}</Link>
              </footer>
            )}
          </section>
        </div>,
        document.body
      )}

      {toast && !open && createPortal(
        <button
          type="button"
          role="status"
          onClick={() => { setToast(null); void openPanel(); }}
          className="toast-in fixed inset-x-3 top-[4.75rem] z-[65] mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-white/10 bg-ink-900 px-4 py-3 text-left shadow-2xl sm:left-auto sm:right-6 sm:mx-0 sm:w-[24rem]"
        >
          <span aria-hidden="true" className="text-xl">🔔</span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold uppercase tracking-wide text-volt">{tr("notif.new")}</span>
            <span className="block truncate text-sm font-semibold text-white">{toast.title}</span>
            <span className="line-clamp-2 block text-sm text-zinc-300">{toast.body}</span>
          </span>
        </button>,
        document.body
      )}
    </>
  );
}
