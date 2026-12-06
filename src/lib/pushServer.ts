import "server-only";
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { asRows } from "@/lib/db";

/**
 * Alertes push (téléphone / ordinateur, même application fermée).
 * Clés VAPID (variables Vercel) : NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:… ou https://…).
 * Sans elles, rien n'est envoyé (la cloche et le son dans l'application marchent toujours).
 */

export interface PushPayload {
  title: string;
  body: string;
  link: string | null;
  tag: string;
}

interface SubRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  silent: boolean;
}

let configured: boolean | null = null;
function configure(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || `mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "contact@kddf-market.com"}`;
  if (!pub || !priv) {
    configured = false;
    return false;
  }
  try {
    webpush.setVapidDetails(subject, pub, priv);
    configured = true;
  } catch (e) {
    console.error("[push] clés VAPID invalides :", e instanceof Error ? e.message : e);
    configured = false;
  }
  return configured;
}

export function pushConfigured(): boolean {
  return configure();
}

/** Envoie la notification à chaque appareil abonné. Les appareils qui n'existent plus (désinstallés, permission retirée) sont supprimés. */
export async function sendPush(subs: SubRow[], payload: PushPayload): Promise<{ sent: number; removed: number; failed: number }> {
  const out = { sent: 0, removed: 0, failed: 0 };
  if (!configure() || subs.length === 0) return out;
  const db = createAdminClient();
  const dead: string[] = [];
  // Par paquets de 20 pour ne pas saturer la fonction serveur
  for (let i = 0; i < subs.length; i += 20) {
    await Promise.all(
      subs.slice(i, i + 20).map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ ...payload, silent: s.silent }),
            { TTL: 60 * 60 * 24, urgency: "high" }
          );
          out.sent++;
        } catch (e) {
          const code = typeof e === "object" && e !== null && "statusCode" in e ? Number((e as { statusCode: unknown }).statusCode) : 0;
          if (code === 404 || code === 410) {
            dead.push(s.id);
            out.removed++;
          } else {
            out.failed++;
            console.warn("[push] envoi échoué", code || (e instanceof Error ? e.message : e));
          }
        }
      })
    );
  }
  if (dead.length > 0) await db.from("push_subscriptions").delete().in("id", dead);
  return out;
}

export async function subscriptionsOf(userIds: string[]): Promise<SubRow[]> {
  if (userIds.length === 0) return [];
  const db = createAdminClient();
  const { data } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth, silent").in("user_id", userIds).limit(2000);
  return asRows<SubRow>(data);
}
