"use client";
import Link from "next/link";
import { formatFcfa } from "@/lib/money";
import type { LiteProduct } from "@/lib/liteProduct";

/** Petite carte produit (résultats de l'assistant et de la recherche par image). */
export default function MiniProduct({ p, onNavigate, className = "" }: { p: LiteProduct; onNavigate?: () => void; className?: string }) {
  return (
    <Link href={`/p/${p.id}`} onClick={onNavigate} className={`mini-product ${className}`}>
      <span className="mini-product-img">
        {p.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.cover_url} alt="" loading="lazy" />
        ) : (
          <span aria-hidden="true" className="mini-product-ph">{p.product_type === "physical" ? "📦" : "⚡"}</span>
        )}
      </span>
      <span className="mini-product-title">{p.title}</span>
      <span className="mini-product-price">{formatFcfa(p.price)}</span>
    </Link>
  );
}
