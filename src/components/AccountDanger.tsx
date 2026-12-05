"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Données personnelles : téléchargement (export) et suppression du compte (avertissement + confirmation en tapant SUPPRIMER). */
export default function AccountDanger() {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const close = useCallback((): void => {
    setOpen(false);
    setWord("");
    setError("");
    openRef.current?.focus();
  }, []);

  // Échap pour fermer (sauf pendant la suppression) + blocage du défilement de la page derrière l'avertissement
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && !loading) close();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus(); // le focus part sur « Annuler » : une validation distraite ne supprime rien
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, loading, close]);

  async function remove(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/account/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: word.trim() }) });
      const json: unknown = await res.json().catch(() => null);
      const msg = json !== null && typeof json === "object" ? (json as { error?: unknown }).error : null;
      if (res.ok) {
        window.location.href = "/?compte=supprime";
        return;
      }
      setError(typeof msg === "string" ? msg : "La suppression a échoué. Réessayez dans un instant.");
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau puis réessayez.");
    }
    setLoading(false);
  }

  return (
    <section className="glass space-y-4 p-5">
      <h2 className="font-display text-xl font-bold text-white">Mes données et mon compte</h2>
      <div className="space-y-2">
        <p className="text-sm text-zinc-400">Téléchargez une copie de vos données (profil, produits, achats, ventes, retraits) au format JSON.</p>
        <a href="/api/account/export" className="btn-ghost inline-flex !py-2" download>Télécharger mes données</a>
      </div>
      <div className="space-y-3 border-t border-white/5 pt-4">
        <p className="text-sm text-zinc-400">
          Supprimer mon compte : votre profil est anonymisé, vos produits sont retirés et vous ne pouvez plus vous connecter. Conditions : portefeuille vide, aucun retrait, litige ou commande physique en cours.
          Les ventes et retraits déjà réalisés sont conservés sans votre nom, comme la loi l&apos;exige pour la comptabilité.
        </p>
        <button ref={openRef} type="button" className="btn-danger" onClick={() => setOpen(true)}>🗑️ Supprimer mon compte</button>
      </div>

      {/* Avertissement affiché au clic. Portail vers <body> : les cartes en verre (backdrop-filter) piégeraient sinon la fenêtre. */}
      {open && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
          <button type="button" aria-label="Fermer l'avertissement" tabIndex={-1} disabled={loading} onClick={close} className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm" />
          <div role="alertdialog" aria-modal="true" aria-labelledby="del-title" aria-describedby="del-desc" className="danger-dialog relative max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-red-500/50 bg-ink-900 p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="text-3xl">⚠️</span>
              <div>
                <h3 id="del-title" className="font-display text-xl font-bold text-red-300">Supprimer définitivement votre compte ?</h3>
                <p id="del-desc" className="mt-1 text-sm font-semibold text-white">Cette action est irréversible : elle ne peut pas être annulée.</p>
              </div>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-300">
              <li>Votre profil est anonymisé (nom, téléphone, WhatsApp, boutique, photos).</li>
              <li>Vos produits sont retirés de la vente.</li>
              <li>Vous ne pourrez plus vous connecter, ni retrouver vos achats et vos téléchargements.</li>
              <li>Si vous n&apos;avez jamais vendu ni retiré d&apos;argent, votre compte et vos fichiers sont effacés pour de bon. Sinon, le compte est désactivé et les écritures comptables sont conservées sans votre nom.</li>
            </ul>
            <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-200">
              À vérifier avant : portefeuille vide, aucun retrait, litige ou commande physique en cours. Pensez à <strong>télécharger vos données</strong> avant de continuer.
            </p>
            <form onSubmit={remove} className="space-y-3">
              <div>
                <label className="label" htmlFor="del-word">Pour confirmer, tapez le mot <strong>SUPPRIMER</strong></label>
                <input id="del-word" className="input" autoComplete="off" autoCapitalize="characters" value={word} onChange={(e) => setWord(e.target.value)} />
              </div>
              {error && <p role="alert" className="whitespace-pre-line text-sm text-red-300">{error}</p>}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button ref={cancelRef} type="button" className="btn-ghost" disabled={loading} onClick={close}>Annuler, garder mon compte</button>
                <button type="submit" className="btn-danger" disabled={loading || word.trim() !== "SUPPRIMER"}>{loading ? "Patientez…" : "Supprimer définitivement"}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
