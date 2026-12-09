/** Produit allégé renvoyé à l'assistant et à la recherche par image (type partagé serveur / navigateur). */
export interface LiteProduct {
  id: string;
  title: string;
  price: number;
  cover_url: string | null;
  product_type: "physical" | "digital";
  city: string | null;
}
