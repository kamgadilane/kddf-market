import { aiConfigured, AI_MODEL_DEFAULT, AI_VISION_MODEL_DEFAULT } from "@/lib/ai";
import { testAi } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Assistant IA", robots: { index: false } };

export default function AdminIa({ searchParams }: { searchParams: { r?: string; m?: string } }) {
  const configured = aiConfigured();
  const model = (process.env.ANTHROPIC_MODEL ?? "").trim() || AI_MODEL_DEFAULT;
  const vision = (process.env.ANTHROPIC_VISION_MODEL ?? "").trim() || AI_VISION_MODEL_DEFAULT;
  const cap = Number(process.env.AI_DAILY_LIMIT) > 0 ? Number(process.env.AI_DAILY_LIMIT) : 4000;
  const web = process.env.AI_WEB_SEARCH !== "0";
  const result = searchParams.r === "ok" ? "ok" : searchParams.r === "ko" ? "ko" : null;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="font-display text-2xl font-bold text-white">Assistant IA : état et test</h1>
      <div className="glass space-y-2 p-5 text-sm text-zinc-300">
        <p>Clé <code>ANTHROPIC_API_KEY</code> : <strong className={configured ? "text-emerald-300" : "text-red-300"}>{configured ? "présente" : "ABSENTE (ajoutez-la sur Vercel puis redéployez)"}</strong></p>
        <p>Modèle de l&apos;assistant : <strong className="text-white">{model}</strong></p>
        <p>Modèle de la recherche par image : <strong className="text-white">{vision}</strong></p>
        <p>Plafond de messages par jour : <strong className="text-white">{cap}</strong></p>
        <p>Recherche sur le web : <strong className="text-white">{web ? "activée" : "désactivée"}</strong></p>
      </div>
      <form action={testAi} className="space-y-3">
        <button className="btn-primary" disabled={!configured}>Tester l&apos;IA maintenant</button>
        <p className="text-xs text-zinc-400">Envoie deux petites demandes de test (texte, puis image) et affiche la réponse ou la cause exacte du problème.</p>
      </form>
      {result && (
        <div role="status" className={`glass whitespace-pre-line p-5 text-sm ${result === "ok" ? "text-emerald-200" : "text-red-200"}`}>
          {searchParams.m ?? (result === "ok" ? "Tout fonctionne." : "Échec.")}
        </div>
      )}
    </div>
  );
}
