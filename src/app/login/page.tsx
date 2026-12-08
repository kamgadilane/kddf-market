"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { explainError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/PasswordInput";
import SocialLogin from "@/components/SocialLogin";

// Redirection après connexion : uniquement vers une page de NOTRE site (pas de lien externe).
function safeNext(next: string | null): string {
  return next !== null && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  // Le mode (connexion / inscription) vient TOUJOURS de l'adresse (?mode=signup) : ainsi les boutons « Connexion » et
  // « Vendre » du menu fonctionnent même quand on est déjà sur cette page (la page ne se recharge pas, seule l'adresse change).
  const mode: "login" | "signup" = params.get("mode") === "signup" ? "signup" : "login";
  function switchMode(target: "login" | "signup") {
    const q = new URLSearchParams(params.toString());
    q.delete("error");
    if (target === "signup") q.set("mode", "signup"); else q.delete("mode");
    const qs = q.toString();
    setMsg("");
    router.replace(qs ? `/login?${qs}` : "/login");
  }
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const urlError = params.get("error");
  const [msg, setMsg] = useState(
    urlError === "lien_invalide"
      ? "Ce lien de confirmation a expiré ou a déjà été utilisé. Connectez-vous, ou demandez un nouveau lien via « Mot de passe oublié »."
      : urlError === "oauth"
        ? "La connexion n'a pas abouti (annulée, refusée ou lien expiré). Réessayez, ou utilisez votre email et votre mot de passe."
        : ""
  );
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    const supabase = createClient();
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext(params.get("next")))}`,
        },
      });
      if (error) setMsg(explainError(error.message));
      else if (!data.session) setMsg("Compte créé. Vérifiez votre email pour confirmer votre inscription.");
      else { router.push(safeNext(params.get("next"))); router.refresh(); }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg(explainError(error.message));
      else {
        // Compte protégé par la 2FA : on demande d'abord le code à 6 chiffres
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        const target = safeNext(params.get("next"));
        router.push(aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2" ? `/login/2fa?next=${encodeURIComponent(target)}` : target);
        router.refresh();
      }
    }
    setLoading(false);
  }

  return (
    <form onSubmit={submit} className="glass mx-auto mt-12 max-w-md space-y-4 p-6 sm:p-8">
      <h1 className="font-display text-2xl font-bold text-white">{mode === "signup" ? "Créer mon compte" : "Connexion"}</h1>
      <SocialLogin mode={mode} next={safeNext(params.get("next"))} onError={setMsg} />
      {mode === "signup" && (
        <div>
          <label className="label" htmlFor="fn">Nom complet</label>
          <input id="fn" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="em">Email</label>
        <input id="em" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div>
        <label className="label" htmlFor="pw">Mot de passe</label>
        <PasswordInput id="pw" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      {msg && <p role="status" className="whitespace-pre-line rounded-xl bg-white/5 px-4 py-2.5 text-sm text-zinc-300">{msg}</p>}
      {mode === "login" && (
        <p className="text-right text-xs">
          <Link href="/mot-de-passe-oublie" className="text-zinc-400 underline hover:text-white">Mot de passe oublié ?</Link>
        </p>
      )}
      <button className="btn-primary w-full" disabled={loading}>{loading ? "…" : mode === "signup" ? "S'inscrire" : "Se connecter"}</button>
      <button type="button" className="w-full text-center text-xs text-zinc-400 hover:text-white" onClick={() => switchMode(mode === "signup" ? "login" : "signup")}>
        {mode === "signup" ? "J'ai déjà un compte" : "Pas encore de compte ? Créer une boutique"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
