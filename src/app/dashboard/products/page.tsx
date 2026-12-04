import FlashError from "@/components/FlashError";
import AffiliateSlider from "@/components/AffiliateSlider";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { asRow, asRows } from "@/lib/db";
import { formatFcfa } from "@/lib/money";
import { productTypeLabel } from "@/lib/labels";
import { healthOf, type Activity } from "@/lib/activity";
import { getFreeProductLimit } from "@/lib/freePlan";
import type { Product } from "@/lib/types";
import { deleteProduct, saveAffiliateSettings, togglePublish, updateStock } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Catalogue" };

type Row = Pick<Product, "id" | "title" | "price" | "product_type" | "digital_kind" | "stock" | "is_published" | "affiliate_enabled" | "affiliate_percent" | "moderation_status" | "moderation_note">;

export default async function ProductsPage({ searchParams }: { searchParams: { erreur?: string; created?: string } }) {
  const user = await getSessionUser();
  if (!user) return null;
  const { data } = await createClient()
    .from("products")
    .select("id, title, price, product_type, digital_kind, stock, is_published, affiliate_enabled, affiliate_percent, moderation_status, moderation_note")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false });
  const products = asRows<Row>(data);
  // Plan gratuit : nombre de produits publiés autorisés (Pro, compte exempté et limite 0 = illimité)
  const limit = await getFreeProductLimit();
  const sb = createClient();
  const [{ data: proRow }, { data: profRow }] = await Promise.all([
    sb.from("active_pro").select("user_id").eq("user_id", user.id).limit(1).maybeSingle(),
    sb.from("profiles").select("commission_exempt, role").eq("id", user.id).maybeSingle(),
  ]);
  const prof = asRow<{ commission_exempt: boolean; role: string }>(profRow);
  // Même règle que le serveur (products_free_limit_guard) : Pro, compte exempté et administrateur publient sans limite
  const unlimited = limit === 0 || proRow !== null || (prof?.commission_exempt ?? false) || prof?.role === "admin";
  // Plan gratuit : compteur du MOIS (remis à zéro le 1er de chaque mois), calculé par le serveur (même règle que le blocage)
  const { data: monthData } = unlimited ? { data: 0 } : await sb.rpc("my_published_this_month");
  const publishedCount = Number(monthData ?? 0);
  const { data: actData } = await createClient()
    .from("seller_product_activity")
    .select("product_id, title, created_at, is_published, views_total, views_3d, sales_3d, shares_3d, last_activity, price")
    .eq("seller_id", user.id);
  const activity = new Map(asRows<Activity>(actData).map((a) => [a.product_id, a]));

  return (
    <div className="space-y-5">
      <FlashError code={searchParams.erreur} />
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-white">Catalogue</h1>
        <Link href="/dashboard/products/new" className="btn-primary">+ Nouveau produit</Link>
      </div>

      {!unlimited && (
        <p className={`rounded-xl px-4 py-3 text-sm ${publishedCount >= limit ? "bg-amber-500/10 text-amber-200" : "bg-white/5 text-zinc-300"}`}>
          Plan gratuit : {publishedCount} / {limit} produits publiés ce mois-ci (le compteur repart à zéro le 1er de chaque mois).{" "}
          {publishedCount >= limit ? "Limite du mois atteinte : vous pourrez publier de nouveau le mois prochain, ou " : ""}
          <Link href="/dashboard/pro" className="underline">{publishedCount >= limit ? "passez Pro pour publier sans limite" : "Passez Pro pour publier sans limite"}</Link>.
        </p>
      )}

      {searchParams.created === "1" && (
        <p role="status" className="rounded-xl bg-jade/15 px-4 py-3 text-sm text-jade-soft">Produit créé. Il sera visible dans la boutique dès que KDDF Market l&apos;aura validé.</p>
      )}

      {products.length === 0 ? (
        <p className="glass p-8 text-center text-sm text-zinc-400">Aucun produit. Créez le premier !</p>
      ) : (
        <div className="space-y-4">
          {products.map((p) => (
            <article key={p.id} className="glass space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/p/${p.id}`} className="font-display text-lg font-semibold text-white hover:text-volt-soft">{p.title}</Link>
                  <p className="text-sm text-zinc-400">{productTypeLabel(p)} · {formatFcfa(p.price)}</p>
                  {p.moderation_status === "pending" && <span className="mt-1 inline-block rounded-full bg-orange-500/20 px-2.5 py-0.5 text-xs font-medium text-orange-300">En attente de validation</span>}
                  {p.moderation_status === "rejected" && (
                    <span className="mt-1 inline-block rounded-full bg-red-500/20 px-2.5 py-0.5 text-xs font-medium text-red-300">Refusé{p.moderation_note ? ` : ${p.moderation_note}` : ""}</span>
                  )}
                  {p.is_published && p.moderation_status === "approved" && activity.get(p.id) && (() => {
                    const h = healthOf(activity.get(p.id) as Activity);
                    const color = h.tone === "green" ? "bg-jade/15 text-jade-soft" : h.tone === "orange" ? "bg-orange-500/20 text-orange-300" : "bg-red-500/20 text-red-300";
                    return <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{h.label}</span>;
                  })()}
                </div>
                <div className="flex gap-2">
                  <form action={togglePublish}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="publish" value={p.is_published ? "0" : "1"} />
                    <button className={p.is_published ? "btn-ghost !px-3 !py-2" : "btn-jade !px-3 !py-2"}>{p.is_published ? "Dépublier" : "Publier"}</button>
                  </form>
                  <form action={deleteProduct}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="btn-ghost !px-3 !py-2 text-red-300">Supprimer</button>
                  </form>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-6 border-t border-white/5 pt-4">
                <form action={saveAffiliateSettings} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="flex items-center gap-2 text-sm text-zinc-300">
                    <input type="checkbox" name="enabled" defaultChecked={p.affiliate_enabled} className="accent-indigo-500" /> Affiliation
                  </label>
                  <div>
                    <AffiliateSlider id={`pct-${p.id}`} name="percent" defaultValue={p.affiliate_percent} />
                  </div>
                  <button className="btn-ghost !px-3 !py-2">Enregistrer</button>
                </form>

                {p.product_type === "physical" && (
                  <form action={updateStock} className="flex items-end gap-3">
                    <input type="hidden" name="id" value={p.id} />
                    <div>
                      <label className="label" htmlFor={`stock-${p.id}`}>Stock</label>
                      <input id={`stock-${p.id}`} name="stock" type="number" min={0} defaultValue={p.stock ?? 0} className="input !w-28 !py-2" />
                    </div>
                    <button className="btn-ghost !px-3 !py-2">Mettre à jour</button>
                  </form>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
