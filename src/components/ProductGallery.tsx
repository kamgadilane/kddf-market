"use client";
import { useRef, useState } from "react";
import ImageLightbox from "@/components/ImageLightbox";
import { useT } from "@/components/LangProvider";

// Grande photo (entière, jamais rognée) + miniatures. Un clic sur la photo ouvre la visionneuse plein écran avec zoom.
export default function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const tr = useT();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  if (images.length === 0) {
    return <div className="aspect-[4/3] w-full rounded-2xl bg-gradient-to-br from-volt/30 via-ink-800 to-jade/20" />;
  }
  const safe = Math.min(index, images.length - 1);

  function close(): void {
    setOpen(false);
    openerRef.current?.focus();
  }

  return (
    <div className="space-y-3">
      <button
        ref={openerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${tr("gallery.open")} — ${title}`}
        className="glass relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden"
      >
        {/* Fond flou de la même photo : l'image est montrée en entier, sans bandes vides */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[safe]} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[safe]} alt={`${title} — photo ${safe + 1}`} className="relative h-full w-full object-contain" />
        <span aria-hidden="true" className="gallery-zoom-badge absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full text-lg">🔍</span>
      </button>
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={tr("gallery.view", { n: i + 1 })}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${i === safe ? "border-volt" : "border-white/10 opacity-70 hover:opacity-100"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {open && <ImageLightbox images={images} title={title} index={safe} onIndex={setIndex} onClose={close} />}
    </div>
  );
}
