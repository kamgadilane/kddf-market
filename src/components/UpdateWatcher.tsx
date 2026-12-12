"use client";
import { useEffect, useState } from "react";
import { useT } from "@/components/LangProvider";

const CURRENT = process.env.NEXT_PUBLIC_BUILD_ID ?? "";

/**
 * Prévient la personne quand une nouvelle version du site est en ligne, pour qu'un appareil resté ouvert
 * (téléphone, application installée) ne garde pas l'ancienne version : un bouton recharge la page.
 * Vérifie au retour sur l'application et toutes les 5 minutes ; ne fait rien en développement.
 */
export default function UpdateWatcher() {
  const t = useT();
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!CURRENT || process.env.NODE_ENV !== "production") return;
    let stopped = false;
    const check = async (): Promise<void> => {
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { build?: string };
        if (!stopped && j.build && j.build !== CURRENT) setAvailable(true);
      } catch {
        /* hors ligne : on réessaiera */
      }
    };
    const onVisible = (): void => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    const tick = window.setInterval(onVisible, 300000);
    const first = window.setTimeout(onVisible, 15000);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(tick);
      window.clearTimeout(first);
    };
  }, []);

  async function reload(): Promise<void> {
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.update();
    } catch {
      /* sans importance */
    }
    window.location.reload();
  }

  if (!available) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-24 z-[70] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-volt/40 bg-ink-900/95 px-4 py-3 text-sm text-white shadow-xl backdrop-blur">
      <span>{t("update.available")}</span>
      <button type="button" onClick={() => void reload()} className="btn-primary !px-4 !py-2 text-sm">{t("update.reload")}</button>
    </div>
  );
}
