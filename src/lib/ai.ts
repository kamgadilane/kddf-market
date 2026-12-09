import "server-only";

/**
 * Appel de l'IA (Claude, d'Anthropic) pour l'assistant KDDF et la recherche par image.
 * - Clé : variable ANTHROPIC_API_KEY (Vercel). Sans clé, l'assistant répond avec sa FAQ intégrée et la recherche par image est indisponible.
 * - Modèle : ANTHROPIC_MODEL (par défaut un modèle rapide et économique, qui comprend aussi les images).
 * - ANTHROPIC_BASE_URL : facultatif (passerelle ou tests).
 * Aucun SDK : un simple fetch, donc aucune dépendance à ajouter au projet.
 */
export const AI_MODEL_DEFAULT = "claude-haiku-5-5";

export function aiConfigured(): boolean {
  return (process.env.ANTHROPIC_API_KEY ?? "").trim() !== "";
}

export type AiBlock =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; tool_use_id: string; content: string; is_error?: boolean };

export interface AiMessage {
  role: "user" | "assistant";
  content: string | AiBlock[];
}

export interface AiTool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface AiReply {
  content: AiBlock[];
  stopReason: string;
}

export class AiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

interface CallOptions {
  system: string;
  messages: AiMessage[];
  tools?: AiTool[];
  maxTokens?: number;
  timeoutMs?: number;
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
        model: (process.env.ANTHROPIC_MODEL ?? "").trim() || AI_MODEL_DEFAULT,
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
      throw new AiError(`Réponse IA refusée (${res.status}).`, res.status);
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
  return blocks.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
}
