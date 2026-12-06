"use client";
import { useEffect, useState } from "react";
import { getDeferredPrompt, isInstalled, isIos, promptInstall, subscribeInstall } from "@/lib/installPrompt";
import { applyTheme, readTheme, type ThemeChoice } from "@/lib/theme";
import { OPEN_WELCOME_EVENT } from "@/components/WelcomePosters";
import { useT } from "@/components/LangProvider";
import { createClient } from "@/lib/supabase/client";
import { alertUser, MODE_EVENT, readMode, unlockAudio, writeMode, type AlertMode } from "@/lib/notifySound";
import { disablePush, enablePush, PUSH_EVENT, readPushState, syncSilent, type PushState } from "@/lib/pushClient";

// Petits blocs interactifs de la page Paramètres (la page elle-même reste côté serveur).
const ROW = "btn-ghost !flex min-h-12 w-full !justify-start gap-3 !px-4 !py-3 text-left text-base";

/** Choix du thème : sombre, clair ou automatique (suit le réglage du téléphone). */
export function ThemeSetting() {
  const tr = useT();
  const [choice, setChoice] = useState<ThemeChoice>("dark");

  useEffect(() => {
    const sync = (): void => setChoice(readTheme() ?? "dark");
    sync();
    window.addEventListener("kddf-theme-change", sync);
    return () => window.removeEventListener("kddf-theme-change", sync);
  }, []);

  const options: { id: ThemeChoice; label: string; icon: string }[] = [
    { id: "dark", label: tr("theme.dark"), icon: "🌙" },
    { id: "light", label: tr("theme.light"), icon: "☀️" },
    { id: "system", label: tr("theme.system"), icon: "💻" },
  ];

  return (
    <div role="radiogroup" aria-label={tr("theme.aria")} className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={choice === o.id}
          onClick={() => applyTheme(o.id)}
          className={`btn-ghost !flex-col !gap-1 !px-2 !py-3 text-sm ${choice === o.id ? "!border-volt ring-2 ring-volt/40 font-semibold" : ""}`}
        >
          <span className="text-xl" aria-hidden="true">{o.icon}</span>
          {o.label}
          {choice === o.id && <span className="sr-only">{tr("theme.chosen")}</span>}
        </button>
      ))}
    </div>
  );
}

/** Installation de l'application sur l'écran d'accueil + vider la mémoire du mode hors connexion (utile si une mise à jour n'apparaît pas). */
export function AppSetting() {
  const tr = useT();
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [canPrompt, setCanPrompt] = useState(false);
  const [help, setHelp] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const refresh = (): void => {
      setInstalled(isInstalled());
      setCanPrompt(getDeferredPrompt() !== null);
    };
    refresh();
    setReady(true);
    return subscribeInstall(refresh);
  }, []);

  async function install(): Promise<void> {
    const ok = await promptInstall();
    if (!ok && !getDeferredPrompt()) setHelp(true);
  }

  async function clearCache(): Promise<void> {
    setMsg("");
    try {
      if ("caches" in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.filter((k) => k.startsWith("kddf-")).map((k) => window.caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
      }
      setMsg(tr("app.cleared"));
      window.setTimeout(() => window.location.reload(), 900);
    } catch {
      setMsg(tr("app.clearFail"));
    }
  }

  return (
    <div className="space-y-2">
      {ready && (
        installed ? (
          <p className="rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-300">{tr("app.installed")}</p>
        ) : (
          <>
            <button type="button" onClick={install} className={ROW}>
              <span aria-hidden="true" className="w-6 text-center text-lg">📲</span>
              <span>{tr("app.install")}</span>
            </button>
            {help && !canPrompt && (
              <p role="status" className="rounded-xl bg-white/5 px-4 py-3 text-xs text-zinc-300">
                {isIos() ? tr("app.iosHelp") : tr("app.androidHelp")}
              </p>
            )}
          </>
        )
      )}
      <button type="button" onClick={clearCache} className={ROW}>
        <span aria-hidden="true" className="w-6 text-center text-lg">🧹</span>
        <span>{tr("app.clear")}<span className="block text-xs font-normal opacity-70">{tr("app.clearHint")}</span></span>
      </button>
      {msg && <p role="status" className="text-sm text-emerald-300">{msg}</p>}
    </div>
  );
}

/** Partager le site (menu de partage du téléphone, sinon copie du lien) + rouvrir le guide de bienvenue. */
export function ShareSetting() {
  const tr = useT();
  const [msg, setMsg] = useState("");

  async function share(): Promise<void> {
    const url = window.location.origin;
    const data = { title: "KDDF Market", text: tr("share.text"), url };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(url);
      setMsg(tr("share.copied"));
    } catch {
      /* partage annulé par l'utilisateur : rien à faire */
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={share} className={ROW}>
        <span aria-hidden="true" className="w-6 text-center text-lg">📤</span>
        <span>{tr("share.share")}</span>
      </button>
      <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_WELCOME_EVENT))} className={ROW}>
        <span aria-hidden="true" className="w-6 text-center text-lg">🎬</span>
        <span>{tr("share.welcome")}</span>
      </button>
      {msg && <p role="status" className="text-sm text-emerald-300">{msg}</p>}
    </div>
  );
}

type Perm = "granted" | "denied" | "prompt" | "unknown";

/** État des autorisations de l'appareil utilisées par le site (caméra et micro : photos et vidéos des produits, litiges, identité). */
export function PermissionsSetting() {
  const tr = useT();
  const [perms, setPerms] = useState<{ camera: Perm; microphone: Perm }>({ camera: "unknown", microphone: "unknown" });

  useEffect(() => {
    let alive = true;
    async function query(name: "camera" | "microphone"): Promise<Perm> {
      try {
        const res = await navigator.permissions.query({ name: name as PermissionName });
        return res.state;
      } catch {
        return "unknown"; // navigateur qui ne sait pas répondre (Safari) : on ne prétend rien
      }
    }
    void Promise.all([query("camera"), query("microphone")]).then(([camera, microphone]) => {
      if (alive) setPerms({ camera, microphone });
    });
    return () => {
      alive = false;
    };
  }, []);

  const rows: { icon: string; label: string; state: Perm }[] = [
    { icon: "📷", label: tr("perm.camera"), state: perms.camera },
    { icon: "🎙️", label: tr("perm.mic"), state: perms.microphone },
  ];

  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm">
          <span aria-hidden="true" className="w-6 text-center text-lg">{r.icon}</span>
          <span className="flex-1">{r.label}</span>
          <span className={r.state === "denied" ? "font-semibold text-red-300" : r.state === "granted" ? "font-semibold text-emerald-300" : "text-zinc-400"}>{tr(`perm.${r.state}` as const)}</span>
        </div>
      ))}
      <p className="text-xs text-zinc-400">{tr("perm.note")}</p>
    </div>
  );
}

/** Notifications : son de cloche / mode silencieux, et alertes sur cet appareil même quand le site est fermé. */
export function NotificationSetting() {
  const tr = useT();
  const [mode, setMode] = useState<AlertMode>("sound");
  const [push, setPush] = useState<PushState | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setMode(readMode());
    const loadPush = (): void => { void readPushState().then(setPush).catch(() => setPush("unsupported")); };
    loadPush();
    void createClient().auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user))).catch(() => setSignedIn(false));
    window.addEventListener(PUSH_EVENT, loadPush);
    const onMode = (): void => setMode(readMode());
    window.addEventListener(MODE_EVENT, onMode);
    return () => {
      window.removeEventListener(PUSH_EVENT, loadPush);
      window.removeEventListener(MODE_EVENT, onMode);
    };
  }, []);

  function choose(next: AlertMode): void {
    unlockAudio();
    writeMode(next);
    setMode(next);
    if (next === "sound") alertUser();
    void syncSilent().catch(() => undefined);
  }

  async function toggle(): Promise<void> {
    setBusy(true);
    setError(false);
    try {
      if (push === "on") {
        await disablePush();
        setPush(await readPushState());
      } else {
        setPush(await enablePush());
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const modes: { id: AlertMode; icon: string; label: string; hint: string }[] = [
    { id: "sound", icon: "🔔", label: tr("notif.sound"), hint: tr("notif.soundHint") },
    { id: "silent", icon: "🔕", label: tr("notif.silent"), hint: tr("notif.silentHint") },
  ];
  const canToggle = push === "on" || push === "off";

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold">{tr("notif.mode")}</p>
        <div role="radiogroup" aria-label={tr("notif.mode")} className="grid grid-cols-2 gap-2">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              onClick={() => choose(m.id)}
              className={`${mode === m.id ? "btn-primary" : "btn-ghost"} !flex-col !gap-1 !py-3 text-sm`}
            >
              <span aria-hidden="true" className="text-xl">{m.icon}</span>
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-zinc-400">{mode === "sound" ? tr("notif.soundHint") : tr("notif.silentHint")}</p>
        {mode === "sound" && (
          <button type="button" onClick={() => { unlockAudio(); alertUser(); }} className="btn-ghost mt-2 !min-h-[40px] !px-4 !py-2 text-sm">🔊 {tr("notif.test")}</button>
        )}
      </div>

      <div className="rounded-xl border border-white/10 p-4">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="w-6 text-center text-lg">📲</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{tr("notif.pushLabel")}</p>
            <p className="text-xs text-zinc-400">{tr("notif.pushHint")}</p>
          </div>
          <span className={`shrink-0 text-sm font-semibold ${push === "on" ? "text-emerald-300" : "text-zinc-400"}`}>{push === "on" ? tr("notif.on") : tr("notif.off")}</span>
        </div>
        {canToggle && signedIn === false && <p className="mt-3 text-sm text-amber-300">{tr("notif.needLogin")}</p>}
        {canToggle && signedIn !== false && (
          <button type="button" onClick={() => void toggle()} disabled={busy} className={`${push === "on" ? "btn-ghost" : "btn-primary"} mt-3 w-full !justify-center`}>
            {busy ? tr("notif.working") : push === "on" ? tr("notif.disable") : tr("notif.enable")}
          </button>
        )}
        {push === "blocked" && <p role="alert" className="mt-3 text-sm text-amber-300">{tr("notif.blocked")}</p>}
        {push === "unsupported" && <p className="mt-3 text-sm text-zinc-400">{tr("notif.unsupported")}</p>}
        {push === "ios-install" && <p className="mt-3 text-sm text-zinc-300">{tr("notif.iosHint")}</p>}
        {push === "no-key" && <p className="mt-3 text-sm text-zinc-400">{tr("notif.noKey")}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-red-300">{tr("notif.error")}</p>}
      </div>
    </div>
  );
}
