import "server-only";

/**
 * Appel de l'IA (Claude, d'Anthropic) pour l'assistant KDDF et la recherche par image.
 * - Clé : variable ANTHROPIC_API_KEY (Vercel). Sans clé, l'assistant répond avec sa FAQ intégrée et la recherche par image est indisponible.
 * - Modèles : ANTHROPIC_MODEL (assistant) et ANTHROPIC_VISION_MODEL (recherche par image) ; valeurs par défaut ci-dessous.
 * - ANTHROPIC_BASE_URL : facultatif (passerelle ou tests).
 * Aucun SDK : un simple fetch, donc aucune dépendance à ajouter au projet.
 */
export const AI_MODEL_DEFAULT = "claude-sonnet-5-5"; // assistant : plus intelligent
export const AI_VISION_MODEL_DEFAULT = "claude-haiku-5-5"; // recherche par image : rapide et économique

export function visionModel(): string {
  return (process.env.ANTHROPIC_VISION_MODEL ?? "").trim() || AI_VISION_MODEL_DEFAULT;
}

export function aiConfigured(): boolean {
  return (process.env.ANTHROPIC_API_KEY ?? "").trim() !== "";
}

export type AiBlock =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; tool_use_id: string; content: string; is_error?: boolean }
  // Blocs de la recherche web faite par Anthropic (server_tool_use, web_search_tool_result…) : à renvoyer tels quels
  | { type: string; [k: string]: unknown };

export interface AiMessage {
  role: "user" | "assistant";
  content: string | AiBlock[];
}

export interface AiTool {
  name: string;
  description?: string;
  input_schema?: Record<string, unknown>;
  /** Outil exécuté par Anthropic (ex : « web_search_20250305 ») */
  type?: string;
  max_uses?: number;
  [k: string]: unknown;
}

export interface AiReply {
  content: AiBlock[];
  stopReason: string;
}

export class AiError extends Error {
  constructor(message: string, readonly status: number, readonly detail: string = "") {
    super(message);
  }
}

/** Explication en français (pour l'administrateur) d'un refus du service d'IA. */
export function explainAiError(e: unknown): string {
  if (!(e instanceof AiError)) return "Erreur inattendue côté site : regardez les journaux Vercel (Logs).";
  const d = e.detail.toLowerCase();
  if (e.status === 503 && d === "") return "La clé ANTHROPIC_API_KEY n'est pas configurée sur Vercel (ou le site n'a pas été redéployé après l'avoir ajoutée).";
  if (e.status === 401) return "La clé est refusée (invalide, mal copiée ou supprimée). Créez une nouvelle clé sur console.anthropic.com puis remplacez-la sur Vercel et redéployez.";
  if (e.status === 403) return "La clé n'a pas le droit d'utiliser ce modèle ou cette région. Vérifiez votre compte sur console.anthropic.com.";
  if (e.status === 404) return "Le modèle demandé n'existe pas ou n'est pas accessible à votre compte. Videz la variable ANTHROPIC_MODEL / ANTHROPIC_VISION_MODEL sur Vercel (ou corrigez le nom) puis redéployez.";
  if (e.status === 400 && (d.includes("credit") || d.includes("balance") || d.includes("billing"))) return "Le solde de crédit Anthropic est insuffisant : ajoutez des crédits sur console.anthropic.com > Billing.";
  if (e.status === 400) return `Requête refusée par l'IA (${e.detail.slice(0, 160) || "détail non fourni"}).`;
  if (e.status === 429) return "Limite d'utilisation de l'IA atteinte chez Anthropic (trop de demandes ou plafond de dépense). Patientez ou augmentez la limite sur console.anthropic.com.";
  if (e.status === 504) return "L'IA a mis trop de temps à répondre. Réessayez.";
  if (e.status === 529 || e.status >= 500) return "Le service d'IA est momentanément surchargé ou en panne. Réessayez dans quelques minutes.";
  return `Erreur de l'IA (${e.status}).`;
}

interface CallOptions {
  system: string;
  messages: AiMessage[];
  tools?: AiTool[];
  maxTokens?: number;
  timeoutMs?: number;
  /** Modèle à utiliser (sinon celui de l'assistant) */
  model?: string;
}

export async function callClaude(opts: CallOptions): Promise<AiReply> {
  const key = (process.env.ANTHROPIC_API_KEY ?? "").trim();
  if (!key) throw new AiError("Clé IA absente.", 503);
  const base = (process.env.ANTHROPIC_BASE_URL ?? "https://api.anthropic.com").replace(/\/+$/, "");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 25_000);
  try {
    const res = await fetch(`${base}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: opts.model || (process.env.ANTHROPIC_MODEL ?? "").trim() || AI_MODEL_DEFAULT,
        max_tokens: opts.maxTokens ?? 700,
        system: opts.system,
        messages: opts.messages,
        ...(opts.tools && opts.tools.length > 0 ? { tools: opts.tools } : {}),
      }),
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      console.error("[ai] erreur", res.status, detail);
      let msg = detail;
      try { msg = ((JSON.parse(detail) as { error?: { message?: string } }).error?.message) ?? detail; } catch { /* texte brut */ }
      throw new AiError(`Réponse IA refusée (${res.status}).`, res.status, msg);
    }
    const json = (await res.json()) as { content?: AiBlock[]; stop_reason?: string };
    return { content: Array.isArray(json.content) ? json.content : [], stopReason: json.stop_reason ?? "" };
  } catch (e) {
    if (e instanceof AiError) throw e;
    const aborted = e instanceof Error && e.name === "AbortError";
    throw new AiError(aborted ? "L'IA a mis trop de temps à répondre." : "L'IA est injoignable.", aborted ? 504 : 502);
  } finally {
    clearTimeout(timer);
  }
}

/** Texte brut d'une réponse (blocs « text » mis bout à bout). */
export function textOf(blocks: AiBlock[]): string {
  return blocks.map((b) => (b.type === "text" && typeof b.text === "string" ? b.text : "")).join("").trim();
}

/** Sources web citées dans une réponse (recherche web) : titre + adresse https, sans doublon. */
export function sourcesOf(blocks: AiBlock[]): { title: string; url: string }[] {
  const out: { title: string; url: string }[] = [];
  for (const b of blocks) {
    const cites = (b as { citations?: unknown }).citations;
    if (b.type !== "text" || !Array.isArray(cites)) continue;
    for (const c of cites as { url?: unknown; title?: unknown }[]) {
      if (typeof c.url !== "string" || !/^https:\/\//.test(c.url) || out.some((o) => o.url === c.url)) continue;
      out.push({ url: c.url, title: typeof c.title === "string" && c.title ? c.title.slice(0, 80) : new URL(c.url).hostname });
    }
  }
  return out.slice(0, 4);
}
