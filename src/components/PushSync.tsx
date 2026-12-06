"use client";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { syncAccount } from "@/lib/pushClient";
import { unlockAudio } from "@/lib/notifySound";

/**
 * Invisible. Rattache les alertes de cet appareil au compte connecté (utilisateur, vendeur, Admin…) et prépare le son de la cloche.
 */
export default function PushSync() {
  useEffect(() => {
    void syncAccount().catch(() => undefined);
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") void syncAccount().catch(() => undefined);
    });
    const unlock = (): void => unlockAudio();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);
  return null;
}
