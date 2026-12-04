"use client";
import { compressImage } from "@/lib/imageCompress";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import CameraInput from "@/components/CameraInput";
import { baseMime, extForMime, isVideoMime } from "@/lib/media";

/** Ajoute une photo de preuve (colis avant envoi côté vendeur, produit reçu côté acheteur). Bucket privé « disputes ». */
export default function DisputePhotoForm({ orderId, label, mode = "dispute" }: { orderId: string; label: string; mode?: "dispute" | "order" }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!file) {
      setMsg({ ok: false, text: "Prenez une photo, filmez le produit ou importez un fichier d'abord." });
      return;
    }
    setBusy(true);
    setMsg(null);
    const supabase = createClient();
    const isVideo = isVideoMime(file.type);
    let small: File;
    try {
      small = isVideo ? file : await compressImage(file); // photo : 800 px / 200 Ko max · vidéo : déjà limitée (30 s, 25 Mo) par le sélecteur
    } catch (err) {
      setBusy(false);
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Image illisible." });
      return;
    }
    const mime = baseMime(small.type);
    const path = `${orderId}/${Date.now()}.${extForMime(mime)}`;
    const up = await supabase.storage.from("disputes").upload(path, small, { contentType: mime });
    if (up.error) {
      setBusy(false);
      setMsg({ ok: false, text: isVideo ? "Envoi impossible (vidéo de 50 Mo maximum, 30 secondes)." : "Envoi impossible (photo JPG/PNG de 4 Mo maximum)." });
      return;
    }
    // mode "order" : photo du colis avant envoi (vendeur) / du produit reçu (acheteur), sans litige ; mode "dispute" : preuve d'un litige ouvert
    const { error } = await supabase.rpc(mode === "order" ? "order_add_photo" : "dispute_attach_photo", { p_order: orderId, p_path: path });
    setBusy(false);
    setMsg(error ? { ok: false, text: isVideo ? "Vidéo non enregistrée." : "Photo non enregistrée." } : { ok: true, text: isVideo ? "Vidéo enregistrée. Merci." : "Photo enregistrée. Merci." });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="label" htmlFor={`dp-${orderId}`}>{label}</label>
      <CameraInput id={`dp-${orderId}`} kind="image-video" onPick={(f) => setFile(f[0] ?? null)} />
      <button className="btn-primary" disabled={busy}>{busy ? "Envoi…" : "Envoyer"}</button>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-jade-soft" : "text-red-300"}`}>{msg.text}</p>}
    </form>
  );
}
