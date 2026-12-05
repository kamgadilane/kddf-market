"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/LangProvider";

export type MobileMenuItem = {
  href: string;
  label: string;
  icon: string;
  primary?: boolean;
};

/**
 * Menu "classeur" pour mobile et tablette : un seul bouton dans la barre du haut,
 * et toutes les options apparaissent dans un tiroir quand on clique dessus.
 */
export default function MobileMenu({
  items,
  signedIn,
  children,
}: {
  items: MobileMenuItem[];
  signedIn: boolean;
  children?: ReactNode;
}) {
  const tr = useT();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  // Fermer automatiquement dès qu'on change de page
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Échap pour fermer + blocage du défilement de la page derrière le tiroir
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, close]);

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? tr("nav.closeMenu") : tr("nav.openMenu")}
        aria-expanded={open}
        aria-controls="menu-mobile"
        className="btn-ghost relative flex h-11 w-11 items-center justify-center !p-0"
      >
        <span className="sr-only">{tr("nav.menu")}</span>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {/* Portail vers <body> : le flou de l'en-tête (backdrop-filter) piégerait sinon le tiroir dans la barre du haut */}
      {open && createPortal(
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label={tr("nav.closeMenu")}
            tabIndex={-1}
            onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-sm"
          />
          <aside
            id="menu-mobile"
            role="dialog"
            aria-modal="true"
            aria-label={tr("nav.mainMenu")}
            className="menu-drawer absolute right-0 top-0 flex h-[100dvh] w-[86%] max-w-sm flex-col overflow-y-auto border-l border-white/10 bg-ink-900 p-4 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg font-bold text-white">{tr("nav.menu")}</p>
              <div className="flex items-center gap-2">
                {/* Paramètres : langue, thème, pays, application, à propos… */}
                <Link
                  href="/parametres"
                  onClick={() => setOpen(false)}
                  aria-label={tr("nav.settings")}
                  title={tr("nav.settings")}
                  className="btn-ghost flex h-11 w-11 items-center justify-center !p-0"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
                  </svg>
                </Link>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label={tr("nav.closeMenu")}
                  className="btn-ghost flex h-11 w-11 items-center justify-center !p-0"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            </div>

            <nav className="flex flex-col gap-2" aria-label={tr("nav.navigation")}>
              {items.map((it) => (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setOpen(false)}
                  className={`${it.primary ? "btn-primary" : "btn-ghost"} !flex min-h-12 w-full !justify-start gap-3 !px-4 !py-3 text-base`}
                >
                  <span aria-hidden="true" className="w-6 text-center text-lg">{it.icon}</span>
                  <span>{it.label}</span>
                </Link>
              ))}
            </nav>

            {children && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <p className="label !mb-2">{tr("nav.countryCurrency")}</p>
                <div className="w-full">{children}</div>
              </div>
            )}

            {signedIn && (
              <form action="/auth/signout" method="post" className="mt-auto pt-6">
                <button className="btn-ghost !flex min-h-12 w-full !justify-start gap-3 !px-4 !py-3 text-base" aria-label={tr("nav.signOut")}>
                  <span aria-hidden="true" className="w-6 text-center text-lg">🚪</span>
                  <span>{tr("nav.signOut")}</span>
                </button>
              </form>
            )}
          </aside>
        </div>,
        document.body
      )}
    </div>
  );
}
