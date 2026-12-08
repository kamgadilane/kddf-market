import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductCard from "@/components/ProductCard";
import { createClient } from "@/lib/supabase/server";
import { asRow, asRows } from "@/lib/db";
import { SHOP_THEMES, resolveShopColor } from "@/lib/shop";
import { hasPaidPhysicalOrder } from "@/lib/contact";
import SellerContact from "@/components/SellerContact";
import SellerTrustLine, { VerifiedBadge } from "@/components/SellerTrustLine";
import ProBadge from "@/components/ProBadge";
import { getSellerTrust } from "@/lib/trust";
import SellerStatsLine from "@/components/SellerStatsLine";
import type { Product, ShopColor, ShopSort, ShopTheme } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Shop {
  id: string;
  full_name: string | null;
  store_name: string | null;
  store_slug: string;
  shop_logo_url: string | null;
  shop_banner_url: string | null;
  shop_description: string | null;
  shop_color: ShopColor;
  shop_color_custom: string | null;
  shop_theme: ShopTheme;
  shop_sort: ShopSort;
  shop_show_whatsapp: boolean;
  city: string | null;
  is_verified: boolean;
}
type Item = Pick<Product, "id" | "title" | "price" | "cover_url" | "images" | "product_type" | "digital_kind" | "stock"> & Partial<Pick<Product, "rating_avg" | "rating_count">>;

async function loadShop(slug: string): Promise<Shop | null> {
  const { data } = await createClient()
    .from("public_profiles")
    .select("id, full_name, store_name, store_slug, shop_logo_url, shop_banner_url, shop_description, shop_color, shop_color_custom, shop_theme, shop_sort, shop_show_whatsapp, city, is_verified")
    .eq("store_slug", slug.toLowerCase())
    .maybeSingle();
  return asRow<Shop>(data);
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const shop = await loadShop(params.slug);
  return { title: shop?.store_name ?? shop?.full_name ?? "Boutique", description: shop?.shop_description?.slice(0, 150) };
}

export default async function ShopPage({ params }: { params: { slug: string } }) {
  const shop = await loadShop(params.slug);
  if (!shop) notFound();
  const { data: proRow } = await createClient().from("active_pro").select("user_id").eq("user_id", shop.id).maybeSingle();
  const isPro = proRow !== null;

  let q = createClient()
    .from("products")
    .select("id, title, price, cover_url, images, product_type, digital_kind, stock, rating_avg, rating_count")
    .eq("seller_id", shop.id)
    .eq("is_published", true)
    .eq("moderation_status", "approved");
  switch (shop.shop_sort) {
    case "oldest": q = q.order("created_at", { ascending: true }); break;
    case "price_asc": q = q.order("price", { ascending: true }); break;
    case "price_desc": q = q.order("price", { ascending: false }); break;
    case "name": q = q.order("title", { ascending: true }); break;
    default: q = q.order("created_at", { ascending: false });
  }
  const products = asRows<Item>((await q).data);

  const trust = await getSellerTrust(shop.id);
  const color = resolveShopColor(shop.shop_color, shop.shop_color_custom);
  const theme = SHOP_THEMES[shop.shop_theme];
  const name = shop.store_name ?? shop.full_name ?? "Boutique";
  // « Contacter le vendeur » : seulement pour un client connecté ayant déjà PAYÉ un produit physique chez ce vendeur
  const canContact = shop.shop_show_whatsapp && (await hasPaidPhysicalOrder(shop.id));

  return (
    <div className="overflow-hidden rounded-3xl border" style={{ backgroundColor: theme.bg, color: theme.text, borderColor: theme.border }}>
      {/* Haut de page : bannière (ou couleur de la boutique) */}
      <div className="relative h-40 sm:h-56" style={{ backgroundColor: color.hex }}>
        {shop.shop_banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shop.shop_banner_url} alt="" className="h-full w-full object-cover" />
        )}
      </div>

      <div className="space-y-6 px-4 pb-10 sm:px-8">
        <div className="relative z-10 -mt-12 flex flex-wrap items-end gap-4">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4" style={{ borderColor: theme.bg, backgroundColor: color.hex }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {shop.shop_logo_url ? <img src={shop.shop_logo_url} alt={`Logo ${name}`} className="h-full w-full object-cover" /> : (
              <span className="flex h-full w-full items-center justify-center font-display text-3xl font-bold" style={{ color: color.text }}>{name.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div className="pb-1">
            <h1 className="flex items-center gap-2 font-display text-3xl font-bold">{name} {shop.is_verified && <VerifiedBadge size={24} />} {isPro && <ProBadge />}</h1>
            {shop.city && <p className="text-sm" style={{ color: theme.muted }}>📍 {shop.city}</p>}
            <SellerTrustLine trust={trust} tone={shop.shop_theme === "light" ? "light" : "dark"} />
            <SellerStatsLine sellerId={shop.id} />
          </div>
        </div>

        {shop.shop_description && <p className="max-w-2xl whitespace-pre-line text-sm" style={{ color: theme.muted }}>{shop.shop_description}</p>}

        {shop.shop_show_whatsapp && (
          canContact ? (
            <SellerContact sellerId={shop.id} productTitle={`un produit de ${name}`} title="Contacter le vendeur" />
          ) : (
            <p className="text-xs" style={{ color: theme.muted }}>Le bouton « Contacter le vendeur » apparaît après votre premier achat de produit physique dans cette boutique.</p>
          )
        )}

        <section>
          <h2 className="mb-4 font-display text-xl font-bold">Tous les produits ({products.length})</h2>
          {products.length === 0 ? (
            <p className="rounded-2xl border p-8 text-center text-sm" style={{ borderColor: theme.border, color: theme.muted }}>Cette boutique n&apos;a pas encore de produit.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  p={p}
                  theme={{ card: theme.card, border: theme.border, text: theme.text, muted: theme.muted, accent: color.hex, accentText: color.text }}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
