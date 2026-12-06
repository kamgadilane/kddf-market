"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/LangProvider";

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const DOUBLE_TAP_ZOOM = 2.5;
const SWIPE_PX = 50;

type Pt = { x: number; y: number };
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Visionneuse plein écran : zoom + / −, pincement à deux doigts, double-toucher, déplacement de la photo zoomée,
 *  glisser pour passer à la photo suivante, flèches du clavier, Échap pour fermer. */
export default function ImageLightbox({ images, title, index, onIndex, onClose }: { images: string[]; title: string; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const tr = useT();
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState<Pt>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Pt>());
  const g = useRef({ startDist: 1, startScale: 1, startPt: { x: 0, y: 0 } as Pt, startPos: { x: 0, y: 0 } as Pt, lastPt: { x: 0, y: 0 } as Pt, moved: false, lastTap: 0 });
  const many = images.length > 1;

  const clampPos = useCallback((p: Pt, s: number): Pt => {
    const el = stageRef.current;
    if (!el || s <= 1) return { x: 0, y: 0 };
    const maxX = ((s - 1) * el.clientWidth) / 2;
    const maxY = ((s - 1) * el.clientHeight) / 2;
    return { x: clamp(p.x, -maxX, maxX), y: clamp(p.y, -maxY, maxY) };
  }, []);

  const zoomTo = useCallback((next: number): void => {
    const s = clamp(next, MIN_ZOOM, MAX_ZOOM);
    setScale(s);
    setPos((p) => clampPos(p, s));
  }, [clampPos]);

  const go = useCallback((step: number): void => {
    if (images.length < 2) return;
    onIndex((index + step + images.length) % images.length);
  }, [images.length, index, onIndex]);

  // Nouvelle photo = retour au zoom normal
  useEffect(() => {
    setScale(1);
    setPos({ x: 0, y: 0 });
  }, [index]);

  // Clavier + blocage du défilement de la page derrière + focus sur « Fermer »
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") zoomTo(scale * 1.5);
      else if (e.key === "-") zoomTo(scale / 1.5);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, go, zoomTo, scale]);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>): void {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      g.current.startDist = Math.max(1, dist(a, b));
      g.current.startScale = scale;
      g.current.moved = true; // un pincement n'est ni un toucher ni un glissement
    } else {
      g.current.startPt = { x: e.clientX, y: e.clientY };
      g.current.lastPt = { x: e.clientX, y: e.clientY };
      g.current.startPos = pos;
      g.current.moved = false;
    }
    setDragging(true);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>): void {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2) {
      const [a, b] = Array.from(pointers.current.values());
      const s = clamp(g.current.startScale * (dist(a, b) / g.current.startDist), MIN_ZOOM, MAX_ZOOM);
      setScale(s);
      setPos((p) => clampPos(p, s));
      return;
    }
    g.current.lastPt = { x: e.clientX, y: e.clientY };
    const dx = e.clientX - g.current.startPt.x;
    const dy = e.clientY - g.current.startPt.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) g.current.moved = true;
    if (scale > 1) setPos(clampPos({ x: g.current.startPos.x + dx, y: g.current.startPos.y + dy }, scale));
  }

  /** Le conteneur « capture » le doigt (e.target est toujours lui) : on teste donc la position par rapport à la photo, zoom compris. */
  function isOnImage(x: number, y: number): boolean {
    const r = imgRef.current?.getBoundingClientRect();
    return r !== undefined && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function onStageClick(e: React.MouseEvent<HTMLDivElement>): void {
    if (g.current.moved) return; // fin d'un glissement ou d'un pincement : pas un toucher
    if (!isOnImage(e.clientX, e.clientY)) onClose();
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>): void {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 1) {
      // fin d'un pincement : le doigt restant continue de déplacer la photo sans saut
      const [rest] = Array.from(pointers.current.values());
      g.current.startPt = rest;
      g.current.lastPt = rest;
      g.current.startPos = pos;
      return;
    }
    if (pointers.current.size > 0) return;
    setDragging(false);
    // Dernière position connue du doigt (plus fiable que celle de l'événement « levé » sur certains appareils)
    const dx = g.current.lastPt.x - g.current.startPt.x;
    const dy = g.current.lastPt.y - g.current.startPt.y;
    if (g.current.moved) {
      if (scale === 1 && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
      return;
    }
    // Toucher le fond sombre ferme, mais au « click » (et non ici) : fermer dès le lever du doigt laissait
    // le « click » fantôme retomber sur la page derrière et rouvrir aussitôt la visionneuse.
    if (!isOnImage(g.current.startPt.x, g.current.startPt.y)) return;
    const now = Date.now();
    if (now - g.current.lastTap < 320) {
      zoomTo(scale > 1 ? 1 : DOUBLE_TAP_ZOOM); // double toucher / double clic
      g.current.lastTap = 0;
    } else {
      g.current.lastTap = now;
    }
  }

  function onWheel(e: React.WheelEvent<HTMLDivElement>): void {
    zoomTo(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  }

  const icon = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="lb-root fixed inset-0 z-[70]">
      <div
        ref={stageRef}
        className="lb-stage absolute inset-0 flex items-center justify-center overflow-hidden px-2 py-16"
        style={{ touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onStageClick}
        onWheel={onWheel}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={images[index]}
          alt={`${title} — ${tr("gallery.counter", { n: index + 1, total: images.length })}`}
          draggable={false}
          className="max-h-full max-w-full select-none object-contain"
          style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${scale})`, transition: dragging ? "none" : "transform .18s ease-out", cursor: scale > 1 ? "grab" : "zoom-in" }}
        />
      </div>

      {/* Commandes en haut à droite : zoom +, zoom −, fermer */}
      <div className="absolute right-3 top-3 flex items-center gap-2">
        <button type="button" className="lb-btn" onClick={() => zoomTo(scale * 1.5)} disabled={scale >= MAX_ZOOM} aria-label={tr("gallery.zoomIn")} title={tr("gallery.zoomIn")}>
          <svg {...icon}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M11 8v6M8 11h6" /></svg>
        </button>
        <button type="button" className="lb-btn" onClick={() => zoomTo(scale / 1.5)} disabled={scale <= MIN_ZOOM} aria-label={tr("gallery.zoomOut")} title={tr("gallery.zoomOut")}>
          <svg {...icon}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M8 11h6" /></svg>
        </button>
        <button ref={closeRef} type="button" className="lb-btn" onClick={onClose} aria-label={tr("gallery.close")} title={tr("gallery.close")}>
          <svg {...icon}><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      {many && (
        <>
          <p className="lb-count absolute left-3 top-4 rounded-full px-3 py-1 text-sm font-semibold" aria-live="polite">{index + 1} / {images.length}</p>
          <button type="button" className="lb-btn absolute left-3 top-1/2 -translate-y-1/2" onClick={() => go(-1)} aria-label={tr("gallery.prev")}>
            <svg {...icon}><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <button type="button" className="lb-btn absolute right-3 top-1/2 -translate-y-1/2" onClick={() => go(1)} aria-label={tr("gallery.next")}>
            <svg {...icon}><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </>
      )}
      {scale === 1 && <p className="lb-count pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs">{tr("gallery.hint")}</p>}
    </div>,
    document.body
  );
}
