"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLang, useT } from "@/components/LangProvider";
import { markPrefsChanged } from "@/lib/prefs";
import { LANGS, LANG_COOKIE, type Lang } from "@/lib/translations";

/** Choix de la langue : mémorisé un an dans un cookie, la page se recharge aussitôt dans la langue choisie. */
export default function LanguageSetting() {
  const lang = useLang();
  const tr = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  function pick(code: Lang): void {
    if (code === lang || busy) return;
    setBusy(true);
    document.cookie = `${LANG_COOKIE}=${code}; Path=/; Max-Age=31536000; SameSite=Lax`;
    markPrefsChanged();
    router.refresh();
    window.setTimeout(() => setBusy(false), 800);
  }

  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label={tr("settings.language")} className="grid grid-cols-2 gap-2">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={lang === l.code}
            disabled={busy}
            onClick={() => pick(l.code)}
            className={`btn-ghost !flex-col !gap-1 !px-2 !py-3 text-sm ${lang === l.code ? "!border-volt ring-2 ring-volt/40 font-semibold" : ""}`}
          >
            <span className="text-xl" aria-hidden="true">{l.flag}</span>
            {l.label}
            {lang === l.code && <span className="sr-only"> ✓</span>}
          </button>
        ))}
      </div>
      <p className="text-xs text-zinc-400">{tr("settings.languageNote")}</p>
    </div>
  );
}
