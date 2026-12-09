import "server-only";
import { createClient } from "@/lib/supabase/server";
import { asRows } from "@/lib/db";
import { cleanSearch } from "@/lib/catalog";

import type { LiteProduct } from "@/lib/liteProduct";
export type { LiteProduct };

interface Row extends LiteProduct {
  description: string | null;
  category: string | null;
}

export interface CatalogQuery {
  keywords: string[];
  category?: string;
  type?: "physical" | "digital";
  maxPrice?: number;
  limit?: number;
}

/** Mots-clés nettoyés (sans caractères spéciaux), sans doublon, 2 à 40 caractères, 8 au maximum. */
export function cleanKeywords(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const k of list) {
    const c = cleanSearch(typeof k === "string" ? k : "").slice(0, 40).toLowerCase();
    if (c.length >= 2 && !out.includes(c)) out.push(c);
    if (out.length >= 8) break;
  }
  return out;
}

/**
 * Cherche dans les produits publiés ET validés (mêmes règles que l'accueil) ceux qui correspondent aux mots-clés.
 * Classement : mot trouvé dans le titre (3 points) ou la description (1 point), catégorie identique (+2). Un produit sans aucun mot trouvé n'est jamais renvoyé.
 */
export async function searchCatalog(q: CatalogQuery): Promise<LiteProduct[]> {
  const kws = cleanKeywords(q.keywords);
  if (kws.length === 0) return [];
  const supabase = createClient();
  let query = supabase
    .from("products")
    .select("id, title, price, cover_url, product_type, city, description, category")
    .eq("is_published", true)
    .eq("moderation_status", "approved");
  query = query.or(kws.flatMap((k) => [`title.ilike.%${k}%`, `description.ilike.%${k}%`]).join(","));
  if (q.type) query = query.eq("product_type", q.type);
  if (typeof q.maxPrice === "number" && Number.isFinite(q.maxPrice) && q.maxPrice > 0) query = query.lte("price", Math.floor(q.maxPrice));
  const { data } = await query.limit(80);
  const scored = asRows<Row>(data)
    .map((r) => {
      const title = (r.title ?? "").toLowerCase();
      const desc = (r.description ?? "").toLowerCase();
      let score = 0;
      for (const k of kws) {
        if (title.includes(k)) score += 3;
        else if (desc.includes(k)) score += 1;
      }
      if (q.category && r.category === q.category && score > 0) score += 2;
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.min(Math.max(q.limit ?? 8, 1), 12)).map(({ r }) => ({
    id: r.id,
    title: r.title,
    price: r.price,
    cover_url: r.cover_url,
    product_type: r.product_type,
    city: r.city,
  }));
}
