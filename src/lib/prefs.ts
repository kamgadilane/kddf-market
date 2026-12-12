// Réglages qui suivent le compte sur tous les appareils : thème, langue, son des notifications.
// Chaque changement fait par la personne note l'heure ici ; PrefsSync compare cette heure à celle du serveur
// pour décider quel appareil a raison (le plus récent gagne).
export const PREFS_TS_KEY = "kddf-prefs-ts";
export const PREFS_DIRTY_EVENT = "kddf-prefs-dirty";

export function readPrefsTs(): number {
  try {
    return Number(window.localStorage.getItem(PREFS_TS_KEY) ?? "0") || 0;
  } catch {
    return 0;
  }
}

export function writePrefsTs(ts: number): void {
  try {
    window.localStorage.setItem(PREFS_TS_KEY, String(ts));
  } catch {
    /* stockage bloqué : la synchronisation reste possible tant que la page est ouverte */
  }
}

/** À appeler quand la PERSONNE change un réglage (pas quand on le récupère depuis le serveur). */
export function markPrefsChanged(): void {
  writePrefsTs(Date.now());
  window.dispatchEvent(new Event(PREFS_DIRTY_EVENT));
}
