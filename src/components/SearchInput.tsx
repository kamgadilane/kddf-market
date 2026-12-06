"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LangProvider";

/** Champ de recherche dont le message d'aide défile doucement quand il est trop long pour la largeur du champ
 *  (le visiteur peut donc le lire en entier). Le défilement s'arrête dès qu'on touche le champ ou qu'on écrit. */
export default function SearchInput({ defaultValue, maxLength = 60 }: { defaultValue: string; maxLength?: number }) {
  const tr = useT();
  const [value, setValue] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const [shift, setShift] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const text = tr("search.placeholder");

  // Mesure : de combien le texte dépasse-t-il le champ ? (0 = il tient, pas d'animation)
  useEffect(() => {
    const measure = (): void => {
      const box = boxRef.current;
      const span = textRef.current;
      if (!box || !span) return;
      setShift(Math.max(0, Math.ceil(span.scrollWidth - box.clientWidth + 6)));
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (ro && boxRef.current) ro.observe(boxRef.current);
    return () => ro?.disconnect();
  }, [text]);

  const showHint = value === "" && !focused;
  const seconds = Math.max(4, Math.round(shift / 18) + 3);
  const animated = showHint && shift > 0;

  return (
    <div ref={boxRef} className="relative min-w-0 flex-1">
      <input
        type="search"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder=" "
        aria-label={tr("search.label")}
        maxLength={maxLength}
        enterKeyHint="search"
        className="w-full"
      />
      {showHint && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center overflow-hidden text-base sm:text-sm">
          <span
            ref={textRef}
            className="ph-text whitespace-nowrap"
            style={animated ? { animation: `ph-scroll ${seconds}s ease-in-out infinite alternate`, ["--ph-shift" as string]: `${shift}px` } : undefined}
          >
            {text}
          </span>
        </span>
      )}
    </div>
  );
}
