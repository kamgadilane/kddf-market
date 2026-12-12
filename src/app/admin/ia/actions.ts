"use server";
import { redirect } from "next/navigation";
import { AiError, aiConfigured, callClaude, explainAiError, textOf, visionModel } from "@/lib/ai";
import { getMyProfile, getSessionUser } from "@/lib/auth";

// Une image de 1 pixel : sert à vérifier que le modèle de la recherche par image accepte les photos.
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/** Test réel de l'IA (réservé à l'administrateur) : texte puis image. Le résultat s'affiche sur la page. */
export async function testAi(): Promise<void> {
  const user = await getSessionUser();
  const profile = user ? await getMyProfile(user.id) : null;
  if (profile?.role !== "admin") redirect("/");
  if (!aiConfigured()) redirect(`/admin/ia?r=ko&m=${encodeURIComponent(explainAiError(new AiError("", 503)))}`);
  const lines: string[] = [];
  let failed = false;
  try {
    const t = await callClaude({ system: "Réponds en un mot.", messages: [{ role: "user", content: "Dis « bonjour »." }], maxTokens: 20, timeoutMs: 20_000 });
    lines.push(`✅ Assistant : l'IA répond (« ${textOf(t.content).slice(0, 40)} »).`);
  } catch (e) {
    failed = true;
    lines.push(`❌ Assistant : ${explainAiError(e)}`);
  }
  try {
    const v = await callClaude({ system: "Réponds en un mot.", model: visionModel(), maxTokens: 20, timeoutMs: 20_000, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/png", data: PIXEL } }, { type: "text", text: "Quelle couleur ? Un mot." }] }] });
    lines.push(`✅ Recherche par image : le modèle lit les images (« ${textOf(v.content).slice(0, 40)} »).`);
  } catch (e) {
    failed = true;
    lines.push(`❌ Recherche par image : ${explainAiError(e)}`);
  }
  redirect(`/admin/ia?r=${failed ? "ko" : "ok"}&m=${encodeURIComponent(lines.join("\n"))}`);
}
