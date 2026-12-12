import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rateLimit";
import { AiError, explainAiError } from "@/lib/ai";

/**
 * Quand l'IA est refusée pour une raison de RÉGLAGE (clé invalide, crédit épuisé, modèle introuvable, limite atteinte),
 * l'administrateur reçoit une notification dans la cloche (au plus une toutes les 6 heures) avec la marche à suivre.
 * Ne bloque jamais la réponse faite au visiteur.
 */
export async function alertAdminsAiProblem(e: unknown): Promise<void> {
  try {
    if (!(e instanceof AiError) || ![400, 401, 403, 404, 429].includes(e.status)) return;
    if (!(await rateLimit("ai-alert", 1, 6 * 3600))) return;
    const admin = createAdminClient();
    const { data } = await admin.from("profiles").select("id").eq("role", "admin").limit(10);
    const ids = (Array.isArray(data) ? (data as { id: string }[]) : []).map((r) => r.id);
    if (ids.length === 0) return;
    await admin.from("user_notifications").insert(ids.map((user_id) => ({
      user_id,
      title: "L'IA ne répond plus",
      body: explainAiError(e).slice(0, 280),
      link: "/admin/ia",
    })));
  } catch (err) {
    console.error("[aiAlert] ignoré :", err);
  }
}
