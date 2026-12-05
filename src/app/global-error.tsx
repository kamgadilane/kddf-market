@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: dark; }

body {
  @apply bg-ink-950 text-zinc-200 antialiased;
  background-image:
    radial-gradient(60rem 30rem at 85% -10%, rgba(99,102,241,.18), transparent 60%),
    radial-gradient(45rem 25rem at -10% 20%, rgba(16,185,129,.10), transparent 60%);
  background-attachment: fixed;
}

@layer components {
  .glass {
    @apply rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl;
  }
  .card-float {
    @apply glass transition duration-300 hover:-translate-y-1 hover:border-volt/50 hover:shadow-glow;
  }
  .btn {
    @apply inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition duration-200 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none;
  }
  .btn-primary { @apply btn bg-volt text-white hover:bg-volt-deep hover:shadow-glow; }
  .btn-ghost { @apply btn border border-white/15 text-zinc-100 hover:bg-white/10; }
  .btn-jade { @apply btn bg-jade text-ink-950 hover:bg-jade-soft; }
  /* Bouton d'action dangereuse (suppression) : toujours rouge vif, texte blanc, dans les deux thèmes */
  .btn-danger { @apply btn bg-red-600 text-white hover:bg-red-700 disabled:opacity-50; }
  .input {
    @apply min-h-[44px] w-full rounded-xl border border-white/10 bg-ink-900/80 px-4 py-3 text-base text-white sm:text-sm placeholder:text-zinc-500 outline-none transition focus:border-volt focus:ring-2 focus:ring-volt/30;
  }
  /* Barre de recherche du catalogue */
  .search-bar { @apply flex items-center gap-2 rounded-2xl border border-white/10 bg-ink-900/80 p-1.5 pl-4 transition focus-within:border-volt focus-within:ring-2 focus-within:ring-volt/30; }
  .search-bar input[type="search"] { @apply min-w-0 flex-1 bg-transparent py-2 text-base text-white outline-none placeholder:text-zinc-500 sm:text-sm; }
  .search-bar input[type="search"]::-webkit-search-cancel-button { display: none; }
  .pill { @apply inline-flex min-h-[40px] cursor-pointer select-none items-center whitespace-nowrap rounded-full border border-white/10 px-4 text-sm font-medium text-zinc-300 transition hover:border-white/30; }
  .select { @apply appearance-none pr-10; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 0.9rem center; background-size: 1rem; }
  .filters > summary { list-style: none; }
  .filters > summary::-webkit-details-marker { display: none; }
  .filters[open] .filters-chevron { transform: rotate(180deg); }
  .label { @apply mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400; }
}

/* Mobile : pas de zoom au double-tap sur les boutons, zones tactiles confortables, encoche (iPhone) et mouvement réduit */
button, a, [role="button"], summary, label { touch-action: manipulation; }
body { padding-bottom: env(safe-area-inset-bottom); -webkit-tap-highlight-color: transparent; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}

.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

/* ========================================================================
   THEME CLAIR (choisi par le visiteur). Le thème sombre reste le thème par défaut.
   On redéfinit ici les couleurs utilisées par le site quand <html data-theme="light">.
   ======================================================================== */
html[data-theme="light"] { color-scheme: light; }
html[data-theme="light"] body {
  background-color: #F8FAFC;
  color: #1E293B;
  background-image:
    radial-gradient(60rem 30rem at 85% -10%, rgba(99,102,241,.10), transparent 60%),
    radial-gradient(45rem 25rem at -10% 20%, rgba(16,185,129,.07), transparent 60%);
}
html[data-theme="light"] .text-white,
html[data-theme="light"] .hover\:text-white:hover { color: #0F172A; }
html[data-theme="light"] .text-zinc-100 { color: #0F172A; }
html[data-theme="light"] .text-zinc-200 { color: #1E293B; }
html[data-theme="light"] .text-zinc-300 { color: #334155; }
html[data-theme="light"] .text-zinc-400 { color: #475569; }
html[data-theme="light"] .text-zinc-500 { color: #64748B; }
html[data-theme="light"] .text-zinc-600 { color: #94A3B8; }
html[data-theme="light"] .text-volt-soft { color: #4338CA; }
html[data-theme="light"] .text-jade-soft { color: #047857; }
html[data-theme="light"] .text-red-300, html[data-theme="light"] .text-red-200, html[data-theme="light"] .text-red-100 { color: #B91C1C; }
html[data-theme="light"] .text-red-400 { color: #DC2626; }
html[data-theme="light"] .text-amber-300, html[data-theme="light"] .text-amber-200, html[data-theme="light"] .text-amber-400, html[data-theme="light"] .hover\:text-amber-300:hover { color: #B45309; }
html[data-theme="light"] .text-amber-100 { color: #78350F; }
html[data-theme="light"] .text-emerald-300 { color: #047857; }
html[data-theme="light"] .text-orange-300, html[data-theme="light"] .text-orange-100 { color: #C2410C; }
html[data-theme="light"] [class*="border-white"] { border-color: rgba(15,23,42,.14); }
html[data-theme="light"] [class*="divide-white"] > :not([hidden]) ~ :not([hidden]) { border-color: rgba(15,23,42,.10); }
html[data-theme="light"] [class*="bg-white/"] { background-color: rgba(15,23,42,.05); }
html[data-theme="light"] .bg-ink-950 { background-color: #F8FAFC; }
html[data-theme="light"] .site-header { background-color: rgba(248,250,252,.88); border-color: rgba(15,23,42,.10); }
html[data-theme="light"] .menu-drawer { background-color: #FFFFFF; box-shadow: -8px 0 32px rgba(15,23,42,.18); }
html[data-theme="light"] .bg-ink-900, html[data-theme="light"] .bg-ink-800 { background-color: #F1F5F9; }
html[data-theme="light"] .glass, html[data-theme="light"] .card-float { background-color: rgba(255,255,255,.85); border-color: rgba(15,23,42,.10); box-shadow: 0 1px 2px rgba(15,23,42,.04); }
html[data-theme="light"] .btn-ghost { color: #1E293B; border-color: rgba(15,23,42,.20); }
/* Bouton « Aide » flottant : fond sombre ET texte clair dans les deux thèmes (le texte devenait sombre sur fond sombre en thème clair) */
html[data-theme="light"] .support-fab { background-color: #0F172A; color: #FFFFFF; border-color: rgba(255,255,255,.15); }
html[data-theme="light"] .support-fab:hover { color: #FFFFFF; border-color: #6366F1; }
html[data-theme="light"] .btn-ghost:hover { background-color: rgba(15,23,42,.06); }
html[data-theme="light"] .input { background-color: #FFFFFF; color: #0F172A; border-color: rgba(15,23,42,.20); }
html[data-theme="light"] .input::placeholder { color: #94A3B8; }
html[data-theme="light"] .search-bar { background-color: #FFFFFF; border-color: rgba(15,23,42,.20); }
html[data-theme="light"] .search-bar input[type="search"] { color: #0F172A; }
html[data-theme="light"] .search-bar input[type="search"]::placeholder { color: #94A3B8; }
html[data-theme="light"] .pill { color: #334155; border-color: rgba(15,23,42,.20); background-color: #FFFFFF; }
html[data-theme="light"] .peer:checked + .pill { background-color: #6366F1; border-color: #6366F1; color: #FFFFFF; }
html[data-theme="light"] .label { color: #475569; }
/* Le texte blanc posé sur un fond coloré (boutons, pastilles) doit rester blanc */
html[data-theme="light"] .bg-volt.text-white, html[data-theme="light"] .bg-red-500.text-white,
html[data-theme="light"] .bg-jade.text-white, html[data-theme="light"] .bg-orange-500.text-white { color: #FFFFFF; }

/* Carte et boutons du sélecteur de thème (lisibles dans les deux thèmes) */
.theme-pop { background-color: #181822; color: #E5E7EB; border-color: rgba(255,255,255,.15); }
.theme-opt { border-color: rgba(255,255,255,.15); }
.theme-opt:hover { background-color: rgba(255,255,255,.08); }
html[data-theme="light"] .theme-pop { background-color: #FFFFFF; color: #0F172A; border-color: rgba(15,23,42,.15); }
html[data-theme="light"] .theme-opt { border-color: rgba(15,23,42,.15); }
html[data-theme="light"] .theme-opt:hover { background-color: rgba(15,23,42,.06); }

/* Bouton rouge : texte blanc même en thème clair (les règles « text-white » du thème clair ne s'appliquent pas ici) */
html[data-theme="light"] .btn-danger { color: #FFFFFF; }
html[data-theme="light"] .btn-danger:hover { color: #FFFFFF; }
