// Appelée par la base de données (pg_net) dès qu'une notification ou une annonce est créée : envoie l'alerte aux appareils abonnés.
// Protégée par le secret CRON_SECRET (en-tête x-push-secret). Ne renvoie jamais d'information sensible.
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { asRow, asRows } from "@/lib/db";
import { pushConfigured, sendPush, subscriptionsOf } from "@/lib/pushServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sameSecret(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameSecret(req.headers.get("x-push-secret"), secret)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  if (!pushConfigured()) return NextResponse.json({ ok: true, skipped: "vapid_non_configure" });

  let kind = "";
  let id = "";
  try {
    const body = (await req.json()) as { kind?: unknown; id?: unknown };
    kind = typeof body.kind === "string" ? body.kind : "";
    id = typeof body.id === "string" ? body.id : "";
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  if (!UUID.test(id) || (kind !== "user" && kind !== "announcement")) {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const db = createAdminClient();

  if (kind === "user") {
    const n = asRow<{ user_id: string; title: string; body: string; link: string | null }>(
      (await db.from("user_notifications").select("user_id, title, body, link").eq("id", id).maybeSingle()).data
    );
    if (!n) return NextResponse.json({ ok: true, skipped: "introuvable" });
    const subs = await subscriptionsOf([n.user_id]);
    const r = await sendPush(subs, { title: n.title, body: n.body, link: n.link, tag: `n-${id}` });
    return NextResponse.json({ ok: true, ...r });
  }

  // Annonce de l'administrateur : on prévient les appareils des personnes concernées (tous / vendeurs / abonnés Pro)
  const a = asRow<{ title: string; body: string; link: string | null; audience: string; expires_at: string | null }>(
    (await db.from("announcements").select("title, body, link, audience, expires_at").eq("id", id).maybeSingle()).data
  );
  if (!a || (a.expires_at && new Date(a.expires_at).getTime() < Date.now())) return NextResponse.json({ ok: true, skipped: "introuvable" });

  const { data: all } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, silent").limit(5000);
  let subs = asRows<{ id: string; user_id: string; endpoint: string; p256dh: string; auth: string; silent: boolean }>(all);
  if (a.audience === "sellers") {
    const ids = Array.from(new Set(subs.map((s) => s.user_id)));
    const { data: sellers } = await db.from("products").select("seller_id").in("seller_id", ids);
    const ok = new Set(asRows<{ seller_id: string }>(sellers).map((p) => p.seller_id));
    subs = subs.filter((s) => ok.has(s.user_id));
  } else if (a.audience === "pro") {
    const ids = Array.from(new Set(subs.map((s) => s.user_id)));
    const { data: pros } = await db.from("pro_subscriptions").select("user_id").in("user_id", ids).eq("status", "paid").lte("starts_at", new Date().toISOString()).gt("ends_at", new Date().toISOString());
    const ok = new Set(asRows<{ user_id: string }>(pros).map((p) => p.user_id));
    subs = subs.filter((s) => ok.has(s.user_id));
  }
  const r = await sendPush(subs, { title: a.title, body: a.body, link: a.link, tag: `a-${id}` });
  return NextResponse.json({ ok: true, ...r });
}
