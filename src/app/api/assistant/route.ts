import { NextResponse } from "next/server";
import { AiError, aiConfigured, callClaude, textOf, type AiBlock, type AiMessage, type AiTool } from "@/lib/ai";
import { faqAnswer, systemPrompt } from "@/lib/assistantKnowledge";
import { searchCatalog, type LiteProduct } from "@/lib/catalogSearch";
import { cleanSearch } from "@/lib/catalog";
import { rateLimit, rateLimitIp, tooManyRequests } from "@/lib/rateLimit";
import { legalInfo } from "@/lib/legal";
import { getTarifs } from "@/lib/tarifs";
import { getFreeProductLimit } from "@/lib/freePlan";
import { getServiceFeeRules } from "@/lib/serviceFeeServer";
import { feeRuleText } from "@/lib/serviceFee";
import { PROVIDERS, PROVIDER_LABELS } from "@/lib/payments";
import { BOOST_PLANS } from "@/lib/boost";
import { normalizeLang } from "@/lib/translations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 12;
const MAX_CHARS = 1500;
const MAX_ROUNDS = 3;

const TOOLS: AiTool[] = [
  {
    name: "search_products",
    description: "Cherche des produits dans le catalogue de KDDF Market (publiés et validés). À utiliser dès que l'utilisateur cherche ou veut acheter quelque chose.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Mots-clés en français, simples et au singulier (ex : « porte-épices », « chaussure homme »)." },
        max_price: { type: "integer", description: "Prix maximum en FCFA (facultatif)." },
        type: { type: "string", enum: ["physical", "digital"], description: "Produit physique ou digital (facultatif)." },
      },
      required: ["query"],
    },
  },
  {
    name: "get_fees",
    description: "Tarifs EXACTS et à jour de la plateforme : commission, frais de retrait, abonnement Pro, limite du plan gratuit, formules de boost, frais de service par moyen de paiement.",
    input_schema: { type: "object", properties: {} },
  },
];

async function runTool(name: string, input: Record<string, unknown>, collected: Map<string, LiteProduct>): Promise<string> {
  if (name === "search_products") {
    const query = cleanSearch(typeof input.query === "string" ? input.query : "");
    if (query.length < 2) return JSON.stringify({ error: "Requête vide." });
    const words = query.split(" ").filter((w) => w.length >= 3).slice(0, 5);
    const maxPrice = typeof input.max_price === "number" ? input.max_price : undefined;
    const type = input.type === "physical" || input.type === "digital" ? input.type : undefined;
    const found = await searchCatalog({ keywords: [query, ...words], maxPrice, type, limit: 6 });
    for (const p of found) collected.set(p.id, p);
    return JSON.stringify({
      count: found.length,
      products: found.map((p) => ({ id: p.id, title: p.title, price_fcfa: p.price, type: p.product_type, city: p.city, link: `/p/${p.id}` })),
      note: found.length === 0 ? "Aucun produit trouvé : propose d'autres mots ou la page d'accueil." : "Présente 2 à 4 de ces produits avec leur prix et leur lien Markdown.",
    });
  }
  if (name === "get_fees") {
    const [t, limit, rules] = await Promise.all([getTarifs(), getFreeProductLimit(), getServiceFeeRules()]);
    return JSON.stringify({
      commission_percent_normal_aujourdhui: t.normalPercent,
      commission_percent_apres_lancement: t.afterLaunchPercent,
      commission_percent_vendeur_pro: t.proPercent,
      abonnement_pro_fcfa_par_30_jours: t.proPrice,
      frais_retrait_percent: t.withdrawalFeePercent,
      frais_retrait_minimum_fcfa: t.withdrawalFeeMin,
      supplement_retrait_express_percent: t.expressFeePercent,
      retrait_minimum_fcfa: 1000,
      produits_gratuits_par_mois: limit === 0 ? "illimité" : limit,
      boost: Object.values(BOOST_PLANS).map((b) => ({ formule: b.label, prix_fcfa: b.price, avantage: b.perk })),
      frais_de_service_acheteur: PROVIDERS.map((p) => `${PROVIDER_LABELS[p].title} : ${feeRuleText(rules[p])}`),
    });
  }
  return JSON.stringify({ error: "Outil inconnu." });
}

/** Messages du navigateur → messages valides pour l'IA (alternance user/assistant, texte seulement, taille limitée). */
function cleanMessages(raw: unknown): AiMessage[] | null {
  if (!Array.isArray(raw)) return null;
  const out: { role: "user" | "assistant"; content: string }[] = [];
  for (const m of raw.slice(-MAX_MESSAGES)) {
    if (m === null || typeof m !== "object") return null;
    const { role, content } = m as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const text = content.replace(/\u0000/g, "").trim().slice(0, MAX_CHARS);
    if (text === "") continue;
    const last = out[out.length - 1];
    if (last && last.role === role) last.content += `\n${text}`;
    else out.push({ role, content: text });
  }
  while (out.length > 0 && out[0].role !== "user") out.shift();
  if (out.length === 0 || out[out.length - 1].role !== "user") return null;
  return out;
}

export async function POST(req: Request): Promise<NextResponse> {
  if (!(await rateLimitIp(req, "assist", 30, 600))) return tooManyRequests("Vous écrivez très vite ! Patientez quelques minutes puis réessayez.");
  let body: { messages?: unknown; lang?: unknown };
  try {
    body = (await req.json()) as { messages?: unknown; lang?: unknown };
  } catch {
    return NextResponse.json({ error: "Message illisible." }, { status: 400 });
  }
  const lang = normalizeLang(typeof body.lang === "string" ? body.lang : null);
  const messages = cleanMessages(body.messages);
  if (!messages) return NextResponse.json({ error: "Écrivez votre question puis envoyez." }, { status: 400 });
  const lastUser = messages[messages.length - 1].content as string;

  const fallback = (): NextResponse => NextResponse.json({ reply: faqAnswer(lastUser, lang), products: [], fallback: true });

  // Sans clé IA, ou plafond journalier global atteint (maîtrise du coût) : réponse de la FAQ intégrée
  const dailyCap = Number(process.env.AI_DAILY_LIMIT) > 0 ? Number(process.env.AI_DAILY_LIMIT) : 4000;
  if (!aiConfigured() || !(await rateLimit("assist-all", dailyCap, 86400))) return fallback();

  try {
    const contact = legalInfo();
    const system = `${systemPrompt({ email: contact.email, phone: contact.phone })}\n\nLangue de l'interface de l'utilisateur : ${lang === "en" ? "anglais" : "français"}.`;
    const convo: AiMessage[] = messages.map((m) => ({ role: m.role, content: m.content }));
    const collected = new Map<string, LiteProduct>();
    let reply = "";
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const res = await callClaude({ system, messages: convo, tools: TOOLS, maxTokens: 700 });
      const uses = res.content.filter((b): b is Extract<AiBlock, { type: "tool_use" }> => b.type === "tool_use");
      if (uses.length === 0 || round === MAX_ROUNDS - 1) {
        reply = textOf(res.content);
        break;
      }
      convo.push({ role: "assistant", content: res.content });
      const results: AiBlock[] = [];
      for (const u of uses) {
        let content: string;
        try {
          content = await runTool(u.name, u.input ?? {}, collected);
        } catch (e) {
          console.error("[assistant] outil en erreur", u.name, e);
          content = JSON.stringify({ error: "Outil momentanément indisponible." });
        }
        results.push({ type: "tool_result", tool_use_id: u.id, content });
      }
      convo.push({ role: "user", content: results });
    }
    if (reply === "") return fallback();
    // Seuls les produits cités dans la réponse (lien /p/<id>) sont montrés en cartes
    const shown = Array.from(collected.values()).filter((p) => reply.includes(p.id)).slice(0, 4);
    return NextResponse.json({ reply, products: shown });
  } catch (e) {
    if (!(e instanceof AiError)) console.error("[assistant]", e);
    return fallback();
  }
}
