"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  IMAGE_MIMES,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_SECONDS,
  VIDEO_MIMES,
  baseMime,
  cameraErrorMessage,
  extForMime,
  isVideoMime,
  pickRecorderMime,
  prefersNativeCamera,
  videoMimeOf,
  videoProblem,
} from "@/lib/media";

/**
 * Choix d'une photo (ou d'une vidéo) : « Prendre une photo », « Filmer » avec la caméra, ou « Importer » depuis l'appareil.
 * - SUR TÉLÉPHONE / TABLETTE : « Prendre une photo » et « Filmer » ouvrent directement l'application caméra de l'appareil
 *   (qui propose elle-même la coche pour valider puis ramène sur le site).
 * - SUR ORDINATEUR : la webcam s'ouvre dans la page, avec un aperçu et une coche ✓ en haut à droite pour valider (ou « Refaire »).
 * - Les vidéos de la webcam sont enregistrées à faible débit (environ 4 Mo pour 30 secondes).
 * - Le composant ne fait QUE choisir le fichier : la vérification, la compression et l'envoi restent dans le formulaire parent.
 */
interface Props {
  /** id du champ « Importer » (pour le <label htmlFor> du parent) */
  id: string;
  /** "image" : photos seulement · "image-video" : photos et vidéos · "video" : vidéos seulement */
  kind?: "image" | "image-video" | "video";
  multiple?: boolean;
  disabled?: boolean;
  /** caméra par défaut : "user" (avant, selfie) ou "environment" (arrière, produit) */
  facing?: "user" | "environment";
  maxSeconds?: number;
  maxVideoBytes?: number;
  /** aperçu du dernier fichier choisi (par défaut : oui, sauf si plusieurs fichiers) */
  preview?: boolean;
  onPick: (files: File[]) => void;
}

/** Durée d'une vidéo importée (null si le navigateur ne la connaît pas : les vidéos webm enregistrées n'ont parfois pas de durée). */
function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    let finished = false;
    const done = (d: number | null) => {
      if (finished) return;
      finished = true;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    v.preload = "metadata";
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => done(null);
    window.setTimeout(() => done(null), 5000);
    v.src = url;
  });
}

export default function CameraInput({ id, kind = "image", multiple = false, disabled = false, facing = "environment", maxSeconds = MAX_VIDEO_SECONDS, maxVideoBytes = MAX_VIDEO_BYTES, preview, onPick }: Props) {
  const video = kind !== "image";
  const photo = kind !== "video";
  const showPreview = preview ?? !multiple;
  const importRef = useRef<HTMLInputElement>(null);
  const nativePhotoRef = useRef<HTMLInputElement>(null);
  const nativeVideoRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState<null | "photo" | "video">(null);
  const [error, setError] = useState("");
  const [shown, setShown] = useState<{ url: string; video: boolean } | null>(null);

  // Libère l'aperçu précédent
  useEffect(() => () => { if (shown) URL.revokeObjectURL(shown.url); }, [shown]);

  const accept = useCallback(
    async (list: ArrayLike<File> | null): Promise<void> => {
      setError("");
      const files = Array.from(list ?? []);
      if (files.length === 0) return;
      const ok: File[] = [];
      for (const raw of files) {
        const vMime = videoMimeOf(raw.name, raw.type);
        if (vMime !== null || isVideoMime(raw.type)) {
          if (!video) {
            setError("Les vidéos ne sont pas acceptées ici : choisissez une photo.");
            continue;
          }
          const mime = vMime ?? baseMime(raw.type);
          const f = new File([raw], raw.name, { type: mime }); // type sans paramètres : exigé par le stockage
          const problem = videoProblem(f.size, await readVideoDuration(f), maxVideoBytes, maxSeconds);
          if (problem) {
            setError(problem);
            continue;
          }
          ok.push(f);
        } else if (!photo) {
          setError("Choisissez une vidéo (pas une photo).");
        } else {
          ok.push(raw);
        }
      }
      if (ok.length === 0) return;
      const last = ok[ok.length - 1];
      if (showPreview && last) setShown({ url: URL.createObjectURL(last), video: isVideoMime(last.type) });
      onPick(ok);
    },
    [maxSeconds, maxVideoBytes, onPick, photo, showPreview, video]
  );

  function openCamera(mode: "photo" | "video"): void {
    setError("");
    const native = prefersNativeCamera(navigator.userAgent, navigator.maxTouchPoints ?? 0, window.matchMedia?.("(pointer: coarse)").matches ?? false);
    const canStream = !!navigator.mediaDevices?.getUserMedia && (mode === "photo" || typeof MediaRecorder !== "undefined");
    if (native || !canStream) openNative(mode); // téléphone : application caméra de l'appareil
    else setOpen(mode); // ordinateur : webcam dans la page
  }

  function openNative(mode: "photo" | "video"): void {
    setOpen(null);
    (mode === "photo" ? nativePhotoRef : nativeVideoRef).current?.click();
  }

  const acceptAttr = (photo && video ? [...IMAGE_MIMES, ...VIDEO_MIMES] : video ? [...VIDEO_MIMES] : [...IMAGE_MIMES]).join(",");

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {photo && <button type="button" className="btn-ghost" disabled={disabled} onClick={() => openCamera("photo")}>📷 Prendre une photo</button>}
        {video && <button type="button" className="btn-ghost" disabled={disabled} onClick={() => openCamera("video")}>🎥 Filmer</button>}
        <button type="button" className="btn-ghost" disabled={disabled} onClick={() => importRef.current?.click()}>📁 Importer</button>
      </div>

      {/* Champ « Importer » (caché : ses boutons sont ci-dessus) */}
      <input ref={importRef} id={id} type="file" accept={acceptAttr} multiple={multiple} disabled={disabled} tabIndex={-1} className="sr-only"
        onChange={(e) => { void accept(e.target.files); e.target.value = ""; }} />
      {/* Repli : appareil photo / caméscope natif du téléphone */}
      {photo && (
        <input ref={nativePhotoRef} type="file" accept="image/*" capture={facing} tabIndex={-1} aria-hidden className="sr-only"
          onChange={(e) => { void accept(e.target.files); e.target.value = ""; }} />
      )}
      {video && (
        <input ref={nativeVideoRef} type="file" accept="video/*" capture={facing} tabIndex={-1} aria-hidden className="sr-only"
          onChange={(e) => { void accept(e.target.files); e.target.value = ""; }} />
      )}

      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
      {shown && (
        <div className="flex items-center gap-3">
          {shown.video ? (
            <video src={shown.url} controls playsInline preload="metadata" className="h-28 rounded-xl border border-white/10" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown.url} alt="Aperçu du fichier choisi" className="h-24 rounded-xl border border-white/10 object-cover" />
          )}
          <button type="button" className="text-xs text-zinc-400 underline" onClick={() => setShown(null)}>Masquer l&apos;aperçu</button>
        </div>
      )}

      {open && (
        <CameraModal
          mode={open}
          initialFacing={facing}
          maxSeconds={maxSeconds}
          onFile={(f) => { setOpen(null); void accept([f]); }}
          onClose={() => setOpen(null)}
          onFallback={() => openNative(open)}
        />
      )}
    </div>
  );
}

function CameraModal({ mode, initialFacing, maxSeconds, onFile, onClose, onFallback }: {
  mode: "photo" | "video";
  initialFacing: "user" | "environment";
  maxSeconds: number;
  onFile: (f: File) => void;
  onClose: () => void;
  onFallback: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const discardRef = useRef(false);
  const [facing, setFacing] = useState(initialFacing);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [err, setErr] = useState("");
  // Photo ou vidéo prise, en attente de validation (coche ✓ en haut à droite)
  const [shot, setShot] = useState<{ file: File; url: string; video: boolean } | null>(null);
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  // Ouvre la caméra (et la referme proprement au changement de caméra ou à la fermeture)
  useEffect(() => {
    let cancelled = false;
    let local: MediaStream | null = null;
    setReady(false);
    setErr("");
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: mode === "video",
        });
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        local = s;
        streamRef.current = s;
        const v = videoRef.current;
        if (v) {
          v.srcObject = s;
          await v.play().catch(() => undefined);
        }
        setReady(true);
      } catch (e) {
        if (!cancelled) setErr(cameraErrorMessage(e instanceof Error ? e.name : undefined));
      }
    })();
    return () => {
      cancelled = true;
      local?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing, mode]);

  // Compte les secondes d'enregistrement
  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  const stopRecording = useCallback(() => {
    const rec = recRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    setRecording(false);
  }, []);

  // Arrêt automatique à la durée maximale
  useEffect(() => {
    if (recording && seconds >= maxSeconds) stopRecording();
  }, [recording, seconds, maxSeconds, stopRecording]);

  const cancel = useCallback(() => {
    discardRef.current = true;
    const rec = recRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    onClose();
  }, [onClose]);

  // Touche Échap = fermer
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") cancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancel]);

  function snap(): void {
    const v = videoRef.current;
    if (!v || !ready || !v.videoWidth || !v.videoHeight) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((b) => {
      if (b) {
        const f = new File([b], `photo-${Date.now()}.jpg`, { type: "image/jpeg" });
        setShot({ file: f, url: URL.createObjectURL(f), video: false });
      } else setErr("La photo n'a pas pu être créée. Réessayez ou utilisez « Importer ».");
    }, "image/jpeg", 0.9);
  }

  function startRecording(): void {
    const s = streamRef.current;
    if (!s || !ready) return;
    const mime = pickRecorderMime((t) => MediaRecorder.isTypeSupported(t));
    let rec: MediaRecorder;
    try {
      // Faible débit : 30 secondes ≈ 4 Mo (le plan gratuit n'a que 1 Go de stockage)
      rec = new MediaRecorder(s, mime ? { mimeType: mime, videoBitsPerSecond: 1_000_000, audioBitsPerSecond: 64_000 } : { videoBitsPerSecond: 1_000_000, audioBitsPerSecond: 64_000 });
    } catch {
      setErr("L'enregistrement vidéo n'est pas pris en charge ici. Utilisez l'appareil photo du téléphone.");
      return;
    }
    const chunks: Blob[] = [];
    discardRef.current = false;
    rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
    rec.onstop = () => {
      if (discardRef.current) return;
      const type = baseMime(rec.mimeType || mime || "video/webm");
      const blob = new Blob(chunks, { type });
      if (blob.size === 0) {
        setErr("La vidéo est vide. Réessayez.");
        return;
      }
      const f = new File([blob], `video-${Date.now()}.${extForMime(type)}`, { type });
      setShot({ file: f, url: URL.createObjectURL(f), video: true });
    };
    rec.start(1000);
    recRef.current = rec;
    setSeconds(0);
    setRecording(true);
  }

  const pill = "rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25 disabled:opacity-40";
  const modal = (
    <div role="dialog" aria-modal="true" aria-label={mode === "photo" ? "Prendre une photo" : "Filmer"} className="fixed inset-0 z-[1000] flex flex-col bg-black p-3 text-white sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className={pill} onClick={cancel} aria-label="Fermer la caméra">✕ Fermer</button>
        {recording ? (
          <span role="timer" className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold">● {seconds} s / {maxSeconds} s</span>
        ) : (
          <span className="text-sm font-semibold">{shot ? "Cela vous convient ?" : mode === "photo" ? "📷 Prendre une photo" : "🎥 Filmer"}</span>
        )}
        {shot ? (
          <button type="button" onClick={() => onFile(shot.file)} aria-label="Valider" title="Valider"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-2xl font-bold text-white shadow-lg transition hover:bg-emerald-400">✓</button>
        ) : (
          <span className="h-11 w-11" aria-hidden />
        )}
      </div>

      <div className="relative my-3 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-black">
        {/* Caméra en direct (cachée pendant la validation, mais gardée ouverte pour « Refaire ») */}
        <video ref={videoRef} playsInline muted autoPlay disablePictureInPicture controlsList="nofullscreen noremoteplayback"
          className={`max-h-full max-w-full object-contain ${shot ? "hidden" : ""}`} style={facing === "user" ? { transform: "scaleX(-1)" } : undefined} />
        {shot && (shot.video ? (
          <video src={shot.url} controls playsInline autoPlay loop disablePictureInPicture className="max-h-full max-w-full object-contain" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot.url} alt="Photo prise" className="max-h-full max-w-full object-contain" />
        ))}
        {!ready && !err && !shot && <p className="absolute px-6 text-center text-sm text-zinc-300">Ouverture de la caméra… acceptez l&apos;autorisation si votre navigateur la demande.</p>}
        {err && (
          <div className="absolute inset-x-4 space-y-3 rounded-xl bg-black/85 p-4 text-center text-sm text-red-200">
            <p role="alert">{err}</p>
            <button type="button" className={pill} onClick={onFallback}>Importer un fichier à la place</button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3 pb-2">
        {shot ? (
          <>
            <button type="button" className={pill} onClick={() => setShot(null)}>↺ Refaire</button>
            <button type="button" className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-400" onClick={() => onFile(shot.file)}>✓ Utiliser {shot.video ? "cette vidéo" : "cette photo"}</button>
          </>
        ) : (
          <>
            <button type="button" className={pill} disabled={recording} onClick={() => setFacing(facing === "user" ? "environment" : "user")}>🔄 Changer de caméra</button>
            {mode === "photo" ? (
              <button type="button" className="rounded-full bg-indigo-500 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-40" disabled={!ready} onClick={snap}>Prendre la photo</button>
            ) : recording ? (
              <button type="button" className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-500" onClick={stopRecording}>⏹ Arrêter</button>
            ) : (
              <button type="button" className="rounded-full bg-indigo-500 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-40" disabled={!ready} onClick={startRecording}>⏺ Démarrer</button>
            )}
          </>
        )}
      </div>
    </div>
  );
  // Affichée à la racine de la page : sinon un parent « verre dépoli » (backdrop-filter) la coince dans sa carte
  return createPortal(modal, document.body);
}
