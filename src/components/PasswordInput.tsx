"use client";
import { forwardRef, useEffect, useState, type InputHTMLAttributes } from "react";
import { useT } from "@/components/LangProvider";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/**
 * Champ « mot de passe » avec un œil pour afficher / masquer ce qu'on tape.
 * - le mot de passe est de nouveau masqué dès qu'on quitte l'onglet (écran verrouillé, changement d'application) ;
 * - toucher l'œil ne fait pas perdre le curseur dans le champ ;
 * - accessible : bouton nommé, état annoncé (aria-pressed), utilisable au clavier.
 */
const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput({ className, ...rest }, ref) {
  const tr = useT();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const hide = (): void => { if (document.visibilityState === "hidden") setShown(false); };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);

  const label = shown ? tr("pw.hide") : tr("pw.show");
  return (
    <div className="pw-field relative">
      <input ref={ref} {...rest} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`input !pr-12 ${className ?? ""}`} />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setShown((v) => !v)}
        aria-label={label}
        title={label}
        aria-pressed={shown}
        className="pw-eye absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-volt"
      >
        {shown ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 3l18 18" />
            <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 8.5 4 9.5 7a11.7 11.7 0 0 1-2.6 3.9M6.5 6.6A11.6 11.6 0 0 0 2.5 12c1 3 4.5 7 9.5 7a9.6 9.6 0 0 0 4.1-.9" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 12C3.5 9 7 5 12 5s8.5 4 9.5 7c-1 3-4.5 7-9.5 7s-8.5-4-9.5-7z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
});

export default PasswordInput;
