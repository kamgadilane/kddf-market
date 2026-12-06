"use client";
import { createClient } from "@/lib/supabase/client";
import { readMode } from "@/lib/notifySound";

/** Alertes push côté navigateur : abonnement de CET appareil, rattaché au compte connecté. */

export const PUSH_FLAG = "kddf-push-on"; // « cet appareil veut des alertes » (pour se réabonner tout seul si le navigateur a perdu l'abonnement)
export const PUSH_EVENT = "kddf-push-change";
export const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PushState = "unsupported" | "ios-install" | "no-key" | "blocked" | "off" | "on";

export function isIosBrowser(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

export function pushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function b64(buf: ArrayBuffer | null): string {
  if (!buf) return "";
  let s = "";
  new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing.active ? existing : await navigator.serviceWorker.ready;
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    return reg.active ? reg : await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await registration();
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function readPushState(): Promise<PushState> {
  if (!pushSupported()) return isIosBrowser() && !isStandalone() ? "ios-install" : "unsupported";
  if (!VAPID_PUBLIC) return "no-key";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";
  return (await currentSubscription()) ? "on" : "off";
}

async function save(sub: PushSubscription): Promise<boolean> {
  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh ?? b64(sub.getKey("p256dh"));
  const auth = json.keys?.auth ?? b64(sub.getKey("auth"));
  const { error } = await createClient().rpc("push_save_subscription", {
    p_endpoint: sub.endpoint, p_p256dh: p256dh, p_auth: auth, p_silent: readMode() === "silent", p_user_agent: navigator.userAgent.slice(0, 300),
  });
  return !error;
}

/** Demande l'autorisation puis abonne l'appareil. Renvoie le nouvel état. */
export async function enablePush(): Promise<PushState> {
  const state = await readPushState();
  if (state !== "off") return state;
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "blocked" : "off";
  const reg = await registration();
  if (!reg) return "unsupported";
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) });
  if (!(await save(sub))) throw new Error("save");
  try { window.localStorage.setItem(PUSH_FLAG, "1"); } catch { /* ignoré */ }
  window.dispatchEvent(new Event(PUSH_EVENT));
  return "on";
}

export async function disablePush(): Promise<void> {
  try { window.localStorage.removeItem(PUSH_FLAG); } catch { /* ignoré */ }
  const sub = await currentSubscription();
  if (sub) {
    await createClient().rpc("push_detach", { p_endpoint: sub.endpoint });
    await sub.unsubscribe().catch(() => false);
  }
  window.dispatchEvent(new Event(PUSH_EVENT));
}

/** Après un changement de mode : le téléphone (serveur) affiche désormais les alertes avec ou sans son. */
export async function syncSilent(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await createClient().rpc("push_set_silent", { p_endpoint: sub.endpoint, p_silent: readMode() === "silent" });
}

/**
 * À chaque visite (et à chaque connexion / déconnexion) : l'abonnement de cet appareil suit le compte connecté.
 * - connecté : l'appareil est rattaché à CE compte (utile quand on bascule entre un compte utilisateur et le compte Admin) ;
 * - déconnecté : l'appareil est détaché, il ne reçoit plus les alertes de l'ancien compte.
 */
export async function syncAccount(): Promise<void> {
  if (!pushSupported() || !VAPID_PUBLIC || Notification.permission !== "granted") return;
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  let sub = await currentSubscription();
  if (!data.user) {
    if (sub) await supabase.rpc("push_detach", { p_endpoint: sub.endpoint });
    return;
  }
  let wanted = false;
  try { wanted = window.localStorage.getItem(PUSH_FLAG) === "1"; } catch { /* ignoré */ }
  if (!sub && wanted) {
    const reg = await registration();
    if (reg) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) }).catch(() => null);
  }
  if (sub) await save(sub);
}
