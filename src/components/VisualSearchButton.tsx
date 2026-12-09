"use client";
import { useT } from "@/components/LangProvider";
import CameraGlyph from "@/components/CameraGlyph";
import { openVisualSearch } from "@/lib/fabEvents";

/** Icône d'appareil photo posée DANS la barre de recherche : ouvre la recherche par image. */
export default function VisualSearchButton() {
  const tr = useT();
  return (
    <button type="button" onClick={openVisualSearch} className="search-cam" aria-label={tr("vs.camera")} title={tr("vs.camera")}>
      <CameraGlyph size={20} />
    </button>
  );
}
