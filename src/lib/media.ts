// Outils purs pour les photos et vidéos prises avec la caméra ou importées (aucun accès navigateur ici : testable partout).

/** Durée maximale d'une vidéo filmée ou importée (secondes) et taille maximale (octets). Doit rester d'accord avec les espaces de stockage (schema.sql, section 36). */
export const MAX_VIDEO_SECONDS = 30;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // = plafond d'un fichier sur le plan gratuit de Supabase

export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
export const VIDEO_MIMES = ["video/mp4", "video/webm", "video/quicktime"] as const;

/** « video/webm;codecs=vp9,opus » devient « video/webm » : le stockage refuse les types avec paramètres. */
export function baseMime(type: string): string {
  return (type.split(";")[0] ?? "").trim().toLowerCase();
}

export function isVideoMime(type: string): boolean {
  return baseMime(type).startsWith("video/");
}

/** Vrai si le chemin d'un fichier stocké (ou son lien temporaire) est une vidéo. */
export function isVideoPath(path: string): boolean {
  return /\.(mp4|webm|mov)(\?|#|$)/i.test(path);
}

export function extForMime(type: string): "mp4" | "webm" | "mov" | "jpg" {
  const m = baseMime(type);
  if (m === "video/mp4") return "mp4";
  if (m === "video/quicktime") return "mov";
  if (m.startsWith("video/")) return "webm";
  return "jpg";
}

/** Type d'une vidéo importée : certains téléphones ne le renseignent pas, on le déduit alors de l'extension. */
export function videoMimeOf(name: string, type: string): string | null {
  const m = baseMime(type);
  if ((VIDEO_MIMES as readonly string[]).includes(m)) return m;
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();
  if (ext === "mp4" || ext === "m4v") return "video/mp4";
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  return null;
}

/** Meilleur format d'enregistrement disponible dans le navigateur (le premier accepté), ou null (le navigateur choisira). */
export function pickRecorderMime(isSupported: (type: string) => boolean): string | null {
  const candidates = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
  for (const c of candidates) if (isSupported(c)) return c;
  return null;
}

/**
 * Faut-il ouvrir directement l'application caméra du téléphone (appareil photo natif) plutôt que la caméra intégrée à la page ?
 * Oui sur téléphone et tablette (l'application caméra propose elle-même la coche de validation) ; non sur ordinateur (webcam intégrée à la page).
 */
export function prefersNativeCamera(userAgent: string, maxTouchPoints: number, coarsePointer: boolean): boolean {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)) return true;
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) return true; // iPad récent : se présente comme un Mac
  return coarsePointer;
}

/** Message d'erreur (français) si la vidéo est trop lourde ou trop longue, sinon null. `duration` = null si inconnue. */
export function videoProblem(size: number, duration: number | null, maxBytes = MAX_VIDEO_BYTES, maxSeconds = MAX_VIDEO_SECONDS): string | null {
  if (size > maxBytes) {
    const mo = (size / (1024 * 1024)).toFixed(0);
    return `Vidéo trop lourde (${mo} Mo, maximum ${Math.round(maxBytes / (1024 * 1024))} Mo). Filmez plus court (${maxSeconds} secondes maximum, si possible en qualité standard : réglage « Vidéo HD 30 images/s » ou moins dans votre appareil photo).`;
  }
  if (duration !== null && duration > maxSeconds + 1) {
    return `Vidéo trop longue (${Math.round(duration)} secondes, maximum ${maxSeconds}). Raccourcissez-la ou filmez-en une nouvelle.`;
  }
  return null;
}

/** Message d'erreur (français) pour un refus d'accès à la caméra. `name` = e.name d'une DOMException. */
export function cameraErrorMessage(name: string | undefined): string {
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Accès à la caméra refusé. Autorisez la caméra pour ce site (cadenas à côté de l'adresse), puis réessayez, ou utilisez « Importer ».";
    case "NotFoundError":
    case "OverconstrainedError":
      return "Aucune caméra trouvée sur cet appareil. Utilisez « Importer ».";
    case "NotReadableError":
    case "AbortError":
      return "La caméra est utilisée par une autre application. Fermez-la, puis réessayez.";
    default:
      return "Impossible d'ouvrir la caméra. Utilisez « Importer » ou réessayez.";
  }
}
