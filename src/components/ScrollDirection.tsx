"use client";
import { useEffect } from "react";

/** Mémorise si on fait défiler la page vers le bas (lecture) ou vers le haut. Les boutons flottants (thème, Aide) s'effacent
 *  vers le bas pour ne plus cacher le texte, et reviennent dès qu'on remonte, ou en haut / en bas de page. */
export default function ScrollDirection() {
  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    let frame = 0;
    const update = (): void => {
      frame = 0;
      const y = window.scrollY;
      const nearTop = y < 80;
      const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 80;
      if (nearTop || nearBottom) root.dataset.fab = "shown";
      else if (Math.abs(y - last) >= 10) root.dataset.fab = y > last ? "hidden" : "shown";
      last = y;
    };
    const onScroll = (): void => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      delete root.dataset.fab;
    };
  }, []);
  return null;
}
