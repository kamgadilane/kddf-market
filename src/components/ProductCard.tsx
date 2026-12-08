import Link from "next/link";
import type { CSSProperties } from "react";
import { formatFcfa } from "@/lib/money";
import { productTypeLabel } from "@/lib/labels";
import type { Product } from "@/lib/types";

type CardProduct = Pick<Product, "id" | "title" | "price" | "cover_url" | "images" | "product_type" | "digital_kind" | "stock"> & Partial<Pick<Product, "rating_avg" | "rating_count" | "city">>;

/** Couleurs d'une boutique (page /boutique/…) : remplacent celles du site pour que la carte suive le thème du vendeur. */
export interface CardTheme {
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
}

export interface CardShop {
  name: string;
  verified: boolean;
}

/**
 * Carte produit « vitrine » : photo carrée, pastille du type de produit, note et ville, mention de livraison / stock,
 * prix en gros, boutique du vendeur. Se lit en 2 colonnes sur téléphone, jusqu'à 5 sur grand écran.
 */
export default function ProductCard({ p, badge, shop, theme }: { p: CardProduct; badge?: string; shop?: CardShop | null; theme?: CardTheme }) {
  const physical = p.product_type === "physical";
  const image = physical ? p.images[0] ?? p.cover_url : p.cover_url;
  const stock = p.stock ?? 0;
  const soldOut = physical && stock <= 0;
  const lowStock = physical && stock > 0 && stock <= 5;
  const amount = formatFcfa(p.price).replace(/\s*FCFA$/, "");
  const rating = Number(p.rating_avg ?? 0);
  const style: CSSProperties | undefined = theme
    ? ({
        "--pc-bg": theme.card,
        "--pc-border": theme.border,
        "--pc-text": theme.text,
        "--pc-muted": theme.muted,
        "--pc-accent": theme.accent,
        "--pc-accent-text": theme.accentText,
        "--pc-price": theme.text,
      } as CSSProperties)
    : undefined;

  return (
    <Link href={`/p/${p.id}`} className={`pcard group${soldOut ? " pcard-off" : ""}`} style={style}>
      <div className="pcard-media">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={p.title} loading="lazy" decoding="async" className="pcard-img" />
        ) : (
          <span className="pcard-empty" aria-hidden="true">{physical ? "📦" : "💾"}</span>
        )}
        <div className="pcard-shade" aria-hidden="true" />
        <div className="pcard-top">
          {badge ? <span className="pcard-flag">★ {badge}</span> : <span />}
          {soldOut && <span className="pcard-sold">Rupture de stock</span>}
        </div>
        <span className="pcard-chip" title={productTypeLabel(p)}>
          <span aria-hidden="true">{physical ? "🚚" : "⚡"}</span> {physical ? "Physique" : productTypeLabel(p).split(" / ")[0]}
        </span>
        <span className="pcard-go" aria-hidden="true">→</span>
      </div>

      <div className="pcard-body">
        <h3 className="pcard-title">{p.title}</h3>

        {((p.rating_count ?? 0) > 0 || p.city) && (
          <p className="pcard-meta">
            {(p.rating_count ?? 0) > 0 && (
              <span className="pcard-rate"><span aria-hidden="true">★</span> {rating.toFixed(1)} <span className="pcard-muted">({p.rating_count})</span></span>
            )}
            {p.city && <span className="pcard-muted">📍 {p.city}</span>}
          </p>
        )}

        <p className={`pcard-promise${lowStock ? " pcard-promise-warn" : ""}`}>
          {physical ? (soldOut ? "Bientôt de retour" : lowStock ? `Plus que ${stock} en stock` : "✓ En stock") : "✓ Accès immédiat après paiement"}
        </p>

        <p className="pcard-price"><span className="pcard-amount font-display">{amount}</span> <span className="pcard-cur">FCFA</span></p>

        {shop && (
          <p className="pcard-shop">
            <span aria-hidden="true">🏪</span> <span className="truncate">{shop.name}</span>
            {shop.verified && <span className="pcard-ok" role="img" aria-label="Vendeur vérifié">✔</span>}
          </p>
        )}
      </div>
    </Link>
  );
}
