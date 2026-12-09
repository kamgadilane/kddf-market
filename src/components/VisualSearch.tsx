"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CameraInput from "@/components/CameraInput";
import { useT } from "@/components/LangProvider";
import CameraGlyph from "@/components/CameraGlyph";
import MiniProduct from "@/components/MiniProduct";
import { compressImage } from "@/lib/imageCompress";
import { openAssistant } from "@/lib/fabEvents";
import type { LiteProduct } from "@/lib/liteProduct";

interface Found {
  what: { label: string; keywords: string[]; category: string };
  products: LiteProduct[];
  q: string;
}

type Step = { name: "pick" } | { name: "analyzing" } | { name: "done"; found: Found } | { name: "error"; message: string };

/** Recherche par image : l'utilisateur prend une photo ou en importe une ; l'IA reconnaît le produit et on lui montre les produits qui lui ressemblent. */
export default function VisualSearch({ onClose }: { onClose: () => void }) {
  const tr = useT();
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; abortRef.current?.abort(); };
  }, [onClose]);

  const analyse = useCallback(async (file: File): Promise<void> => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPreview(URL.createObjectURL(file));
    setStep({ name: "analyzing" });
    try {
      // La photo est réduite avant l'envoi (rapide même avec une connexion lente) ; le serveur ne la garde pas
      const small = await compressImage(file, { maxSide: 1024, maxBytes: 350 * 1024 });
      const fd = new FormData();
      fd.append("image", small);
      const res = await fetch("/api/visual-search", { method: "POST", body: fd, signal: ctrl.signal });
      const data = (await res.json().catch(() => null)) as (Found & { message?: string }) | null;
      if (!res.ok || !data || !data.what) {
        setStep({ name: "error", message: data?.message ?? tr("vs.error") });
        return;
      }
      setStep({ name: "done", found: data });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setStep({ name: "error", message: e instanceof Error && /image|photo/i.test(e.message) ? e.message : tr("vs.error") });
    }
  }, [tr]);

  const pickFiles = useCallback((files: File[]): void => {
    const f = files.find((x) => x.type.startsWith("image/")) ?? files[0];
    if (f) void analyse(f);
  }, [analyse]);

  // Coller une image (Ctrl+V) pendant que la fenêtre est ouverte
  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith("image/"));
      if (f) { e.preventDefault(); void analyse(f); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [analyse]);

  function again(): void {
    abortRef.current?.abort();
    setPreview(null);
    setStep({ name: "pick" });
  }

  function goCatalogue(q: string): void {
    onClose();
    router.push(`/?q=${encodeURIComponent(q.slice(0, 60))}#catalogue`);
  }

  const found = step.name === "done" ? step.found : null;
  const recognised = found !== null && found.what.keywords.length > 0;

  return createPortal(
    <div className="sheet-root" role="presentation">
      <div className="sheet-scrim" onClick={onClose} />
      <section
        role="dialog" aria-modal="true" aria-label={tr("vs.title")} className="sheet vs-sheet"
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pickFiles(Array.from(e.dataTransfer.files)); }}
      >
        <header className="sheet-head">
          <span className="vs-badge" aria-hidden="true"><CameraGlyph size={22} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="sheet-title">{tr("vs.title")}</h2>
            <p className="sheet-sub">{tr("vs.subtitle")}</p>
          </div>
          <button type="button" className="sheet-icon" onClick={onClose} aria-label={tr("vs.close")}>✕</button>
        </header>

        <div className="vs-body">
          {step.name === "pick" && (
            <div className={`vs-drop ${dragging ? "is-over" : ""}`}>
              <div className="vs-frame" aria-hidden="true"><span /><span /><span /><span /><CameraGlyph size={44} /></div>
              <p className="vs-drop-text">{tr("vs.drop")}</p>
              <div className="vs-actions"><CameraInput id="vs-import" kind="image" preview={false} onPick={pickFiles} /></div>
            </div>
          )}

          {(step.name === "analyzing" || step.name === "error") && preview && (
            <div className={`vs-preview ${step.name === "analyzing" ? "is-scanning" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" />
              {step.name === "analyzing" && <><span className="vs-laser" aria-hidden="true" /><span className="vs-frame-corners" aria-hidden="true" /></>}
            </div>
          )}

          {step.name === "analyzing" && <p className="vs-status" role="status">{tr("vs.analyzing")}</p>}

          {step.name === "error" && (
            <div className="vs-msg" role="alert">
              <p>{step.message}</p>
              <button type="button" className="btn-primary !min-h-[44px] !px-5" onClick={again}>{tr("vs.again")}</button>
            </div>
          )}

          {found && (
            <div className="space-y-4">
              <div className="vs-result-head">
                {preview && (
                  <div className="vs-preview">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="" />
                  </div>
                )}
                <div>
                  {recognised ? (
                    <>
                      <p className="vs-found">✨ {tr("vs.found", { what: found.what.label || found.what.keywords[0] })}</p>
                      <div className="vs-chips" aria-label={tr("vs.refine")}>
                        {found.what.keywords.map((k) => <button key={k} type="button" className="vs-chip" onClick={() => goCatalogue(k)}>{k}</button>)}
                      </div>
                    </>
                  ) : (
                    <p className="vs-msg-text">{tr("vs.notFound")}</p>
                  )}
                </div>
              </div>

              {recognised && found.products.length > 0 && (
                <>
                  <p className="vs-count">{tr("vs.results", { n: found.products.length })}</p>
                  <div className="vs-grid">{found.products.map((p) => <MiniProduct key={p.id} p={p} onNavigate={onClose} className="mini-product-lg" />)}</div>
                  <button type="button" className="btn-primary w-full !min-h-[46px]" onClick={() => goCatalogue(found.q)}>{tr("vs.seeAll")}</button>
                </>
              )}
              {recognised && found.products.length === 0 && <p className="vs-msg-text">{tr("vs.none")}</p>}

              <div className="vs-foot-actions">
                <button type="button" className="btn-ghost" onClick={again}>📷 {tr("vs.again")}</button>
                <button type="button" className="btn-ghost" onClick={() => { onClose(); openAssistant(recognised ? found.what.label || found.what.keywords[0] : undefined); }}>✨ {tr("vs.askAi")}</button>
              </div>
            </div>
          )}
        </div>
        <footer className="sheet-foot"><p className="ai-note">🔒 {tr("vs.privacy")}</p></footer>
      </section>
    </div>,
    document.body,
  );
}
