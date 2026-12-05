"use client";
import { useEffect } from "react";
import { reportError } from "@/lib/reportError";

// Dernier filet de sécurité : erreur dans la mise en page elle-même (le style du site peut ne pas être chargé : styles en ligne).
export default function GlobalError({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportError(error), [error]);
  return (
    <html lang="fr">
      <body style={{ margin: 0, background: "#0b0b12", color: "#fff", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", padding: 16 }}>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <h1 style={{ fontSize: 24 }}>Oups, un problème est survenu</h1>
          <p style={{ color: "#c4c4d0", fontSize: 14 }}>
            Le site n&apos;a pas pu s&apos;afficher. Rechargez la page. Si cela continue, revenez dans quelques minutes : l&apos;équipe a été prévenue.
          </p>
          {error.digest && <p style={{ color: "#8a8a99", fontFamily: "monospace", fontSize: 12 }}>Référence : {error.digest}</p>}
          {/* Vrais liens du navigateur : fonctionnent même si le site ne s'est pas chargé correctement */}
          <p style={{ marginTop: 12 }}>
            <a href="" style={{ display: "inline-block", padding: "10px 20px", borderRadius: 12, background: "#6366f1", color: "#fff", fontSize: 15, textDecoration: "none", marginRight: 8 }}>Réessayer</a>
            <a href="/" style={{ display: "inline-block", padding: "10px 20px", borderRadius: 12, border: "1px solid #3f3f4d", color: "#fff", fontSize: 15, textDecoration: "none" }}>Accueil</a>
          </p>
        </div>
      </body>
    </html>
  );
}
