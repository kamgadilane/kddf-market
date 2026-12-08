"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { explainError } from "@/lib/errors";

/**
 * « Continuer avec Google / Facebook / LinkedIn ».
 * Les boutons n'apparaissent QUE pour les services activés dans Supabase (Authentication > Providers) :
 * on interroge les réglages publics de Supabase, donc aucun bouton cassé tant qu'un service n'est pas configuré.
 */

type ProviderId = "google" | "facebook" | "linkedin_oidc";

interface ProviderInfo {
  id: ProviderId;
  /** clé dans la réponse /auth/v1/settings de Supabase */
  settingKeys: string[];
  label: string;
  tone: string;
  icon: React.ReactNode;
}

const PROVIDERS: ProviderInfo[] = [
  {
    id: "google",
    settingKeys: ["google"],
    label: "Google",
    tone: "#4285F4",
    icon: (
      <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
        <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
      </svg>
    ),
  },
  {
    id: "facebook",
    settingKeys: ["facebook"],
    label: "Facebook",
    tone: "#1877F2",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="12" fill="#1877F2" />
        <path fill="#fff" d="M16.7 15.5l.5-3.5h-3.4V9.8c0-1 .5-1.9 2-1.9h1.5V4.9S16 4.7 14.8 4.7c-2.5 0-4.1 1.5-4.1 4.2V12H7.9v3.5h2.8V24h3.1v-8.5h2.9z" />
      </svg>
    ),
  },
  {
    id: "linkedin_oidc",
    settingKeys: ["linkedin_oidc", "linkedin"],
    label: "LinkedIn",
    tone: "#0A66C2",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <rect width="24" height="24" rx="4" fill="#0A66C2" />
        <path fill="#fff" d="M6.9 9.6H4.3V19h2.6V9.6zM5.6 5.3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM19.7 13.6c0-2.5-1.3-4.2-3.6-4.2-1.2 0-2.1.6-2.5 1.3V9.6H11V19h2.6v-5c0-1.3.5-2.3 1.7-2.3 1.2 0 1.7.9 1.7 2.3v5h2.7v-5.4z" />
      </svg>
    ),
  },
];

let enabledCache: Promise<Set<string>> | null = null;

/** Services activés côté Supabase (réglages publics). En cas de problème réseau : aucun bouton, la connexion par email reste là. */
function loadEnabled(): Promise<Set<string>> {
  if (enabledCache) return enabledCache;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  enabledCache = (async () => {
    try {
      if (!base || !key) return new Set<string>();
      const res = await fetch(`${base}/auth/v1/settings`, { headers: { apikey: key } });
      if (!res.ok) return new Set<string>();
      const json = (await res.json()) as { external?: Record<string, unknown> };
      return new Set(Object.entries(json.external ?? {}).filter(([, v]) => v === true).map(([k]) => k));
    } catch {
      enabledCache = null; // on réessaiera au prochain affichage
      return new Set<string>();
    }
  })();
  return enabledCache;
}

export default function SocialLogin({ next, mode, onError }: { next: string; mode: "login" | "signup"; onError: (message: string) => void }) {
  const [enabled, setEnabled] = useState<Set<string> | null>(null);
  const [busy, setBusy] = useState<ProviderId | null>(null);

  useEffect(() => {
    let alive = true;
    void loadEnabled().then((s) => { if (alive) setEnabled(s); });
    return () => { alive = false; };
  }, []);

  const list = enabled ? PROVIDERS.filter((p) => p.settingKeys.some((k) => enabled.has(k))) : [];
  if (enabled !== null && list.length === 0) return null;

  async function go(p: ProviderInfo): Promise<void> {
    setBusy(p.id);
    onError("");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: p.id,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        // Google : laisse choisir le compte (utile si plusieurs comptes sur le téléphone)
        queryParams: p.id === "google" ? { prompt: "select_account" } : undefined,
      },
    });
    if (error) {
      onError(explainError(error.message));
      setBusy(null);
    }
    // sans erreur : le navigateur part vers le service choisi, puis revient sur /auth/callback
  }

  return (
    <div className="space-y-3" aria-busy={enabled === null}>
      {enabled === null ? (
        <>
          <div className="social-skel" /><div className="social-skel" /><div className="social-skel" />
        </>
      ) : (
        <ul className="space-y-3" aria-label={mode === "signup" ? "S'inscrire avec un autre compte" : "Se connecter avec un autre compte"}>
          {list.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => void go(p)}
                disabled={busy !== null}
                style={{ ["--brand" as string]: p.tone }}
                className="social-btn group"
              >
                <span className="social-badge">{p.icon}</span>
                <span className="social-label">{busy === p.id ? "…" : `Continuer avec ${p.label}`}</span>
                <span className="social-arrow" aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {enabled !== null && (
        <div className="flex items-center gap-3 pt-1 text-xs font-semibold uppercase tracking-widest text-zinc-500" role="separator" aria-label="ou">
          <span className="h-px flex-1 bg-white/10" />
          <span>ou</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>
      )}
    </div>
  );
}
