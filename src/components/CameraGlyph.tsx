/** Pictogramme appareil photo avec viseur (même dessin que l'icône de la barre de recherche). */
export default function CameraGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H8M16 4h1.5A2.5 2.5 0 0 1 20 6.5V8M20 16v1.5a2.5 2.5 0 0 1-2.5 2.5H16M8 20H6.5A2.5 2.5 0 0 1 4 17.5V16" />
      <path d="M8.5 9.5h1.2l.8-1.2h3l.8 1.2h1.2a1 1 0 0 1 1 1V15a1 1 0 0 1-1 1H8.5a1 1 0 0 1-1-1v-4.5a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="12.6" r="1.7" />
    </svg>
  );
}
