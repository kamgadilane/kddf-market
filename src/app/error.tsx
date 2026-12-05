"use client";
import { useEffect, useState } from "react";
import { reportError } from "@/lib/reportError";
import { explain } from "@/lib/errors";

// Page d'erreur générale : affichée quand une page plante côté serveur ou navigateur.
// Les trois boutons sont de VRAIS liens du navigateur (rechargement complet) et non de la navigation interne de Next :
// ils fonctionnent même si la page est dans un état bloqué ou si le JavaScript n'a pas fini de se charger.
export default function ErrorPage({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  const [retrying, setRetrying] = useState(false);
  useEffect(() => reportError(error), [error]); // l'erreur est notée dans Admin > Erreurs
  const ref = error.digest ? encodeURIComponent(error.digest) : "";
  return (
    <div className="glass mx-auto mt-16 max-w-lg space-y-4 p-6 text-center sm:p-8">
      <h1 className="font-display text-2xl font-bold text-white">Oups, un problème est survenu</h1>
      <p className="whitespace-pre-line text-left text-sm text-zinc-300">
        {explain(
          "Cette page n'a pas pu s'afficher (erreur du serveur ou de la base de données, souvent une connexion Supabase absente ou une base non installée).",
          "Rechargez la page. Si cela continue, le propriétaire du site doit vérifier les variables Supabase sur Vercel et que supabase/schema.sql a bien été exécuté."
        )}
      </p>
      {error.digest && <p className="font-mono text-xs text-zinc-500">Référence : {error.digest}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {/* href vide = recharge la page actuelle depuis le serveur */}
        <a href="" onClick={() => setRetrying(true)} className="btn-primary !py-2">{retrying ? "Nouvelle tentative…" : "Réessayer"}</a>
        <a href="/" className="btn-ghost !py-2">Accueil</a>
        <a href={`/support${ref ? `?ref=${ref}` : ""}`} className="btn-ghost !py-2">Signaler ce problème</a>
      </div>
    </div>
  );
}
