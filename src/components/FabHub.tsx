"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/components/LangProvider";
import CameraGlyph from "@/components/CameraGlyph";
import { FAB_EVENT, type FabAction } from "@/lib/fabEvents";
import type { TranslationKey } from "@/lib/translations";

// Les fenêtres lourdes ne sont chargées qu'à la première ouverture : l'accueil reste léger.
const AssistantChat = dynamic(() => import("@/components/AssistantChat"), { ssr: false });
const VisualSearch = dynamic(() => import("@/components/VisualSearch"), { ssr: false });

interface Item {
  id: string;
  icon: ReactNode;
  tone: string;
  label: TranslationKey;
  hint: TranslationKey;
  href?: string;
  ai?: boolean;
}

const ITEMS: Item[] = [
  { id: "assistant", icon: <span className="text-lg">✨</span>, tone: "violet", label: "fab.assistant", hint: "fab.assistantHint", ai: true },
  { id: "visual", icon: <CameraGlyph size={20} />, tone: "orange", label: "fab.visual", hint: "fab.visualHint", ai: true },
  { id: "track", icon: <span className="text-lg">📦</span>, tone: "emerald", label: "fab.track", hint: "fab.trackHint", href: "/suivre-commande" },
  { id: "quote", icon: <span className="text-lg">🏷️</span>, tone: "amber", label: "fab.quote", hint: "fab.quoteHint", href: "/grossistes" },
  { id: "support", icon: <span className="text-lg">💬</span>, tone: "sky", label: "fab.support", hint: "fab.supportHint", href: "/support" },
];

/**
 * Bouton flottant « Aide » : ouvre un panneau de raccourcis (assistant IA, recherche par image, suivi de commande, devis, support, haut de page)
 * et héberge les deux fenêtres IA. Remplace l'ancien bouton « Aide » qui ne faisait qu'ouvrir la page Support.
 */
export default function FabHub() {
  const tr = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [assistant, setAssistant] = useState<{ prefill?: string } | null>(null);
  const [visual, setVisual] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const closePanel = useCallback((focusBack = false) => {
    setOpen(false);
    if (focusBack) btnRef.current?.focus();
  }, []);
  const closeAssistant = useCallback(() => setAssistant(null), []);
  const closeVisual = useCallback(() => setVisual(false), []);

  // Ouverture depuis n'importe quel bouton du site (icône appareil photo de la recherche, etc.)
  useEffect(() => {
    const onFab = (e: Event): void => {
      const a = (e as CustomEvent<FabAction>).detail;
      setOpen(false);
      if (a.type === "assistant") setAssistant({ prefill: a.prefill });
      else setVisual(true);
    };
    window.addEventListener(FAB_EVENT, onFab);
    return () => window.removeEventListener(FAB_EVENT, onFab);
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  // Panneau ouvert : Échap le ferme, un clic à côté aussi, et le premier raccourci reçoit le focus
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => { if (e.key === "Escape") closePanel(true); };
    const onDown = (e: MouseEvent | TouchEvent): void => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      closePanel();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    panelRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open, closePanel]);

  function act(id: string): void {
    setOpen(false);
    if (id === "assistant") setAssistant({});
    else if (id === "visual") setVisual(true);
  }

  function toTop(): void {
    setOpen(false);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  }

  return (
    <>
      <div className="fab-hub float-fab fixed bottom-4 right-4 z-40" data-open={open}>
        {open && (
          <div ref={panelRef} role="dialog" aria-label={tr("fab.title")} className="fab-panel">
            {ITEMS.map((it) => {
              const inner = (
                <>
                  <span className={`fab-ico fab-${it.tone}`}>{it.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="fab-label">{tr(it.label)}{it.ai && <em className="fab-ai">IA</em>}</span>
                    <span className="fab-hint">{tr(it.hint)}</span>
                  </span>
                </>
              );
              return it.href ? (
                <Link key={it.id} href={it.href} className="fab-item" onClick={() => closePanel()}>{inner}</Link>
              ) : (
                <button key={it.id} type="button" className="fab-item" onClick={() => act(it.id)}>{inner}</button>
              );
            })}
            <button type="button" className="fab-item fab-top" onClick={toTop}>
              <span className="fab-ico fab-slate"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7M5 21h14" /></svg></span>
              <span className="fab-label">{tr("fab.top")}</span>
            </button>
          </div>
        )}
        <button
          ref={btnRef}
          type="button"
          className="fab-btn"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={open ? tr("fab.close") : tr("fab.open")}
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true">{open ? "✕" : "✨"}</span> {tr("support.help")}
        </button>
      </div>
      {assistant && <AssistantChat prefill={assistant.prefill} onClose={closeAssistant} />}
      {visual && <VisualSearch onClose={closeVisual} />}
    </>
  );
}
