"use client";

/**
 * Son de cloche et mode silencieux des notifications (réglage propre à cet appareil, mémorisé dans le navigateur).
 * Le son est fabriqué par le navigateur (Web Audio) : aucun fichier à charger, il marche aussi hors ligne.
 */

import { markPrefsChanged } from "@/lib/prefs";

export type AlertMode = "sound" | "silent";
export const MODE_KEY = "kddf-notif-mode";
export const MODE_EVENT = "kddf-notif-mode-change";

export function readMode(): AlertMode {
  try {
    return window.localStorage.getItem(MODE_KEY) === "silent" ? "silent" : "sound";
  } catch {
    return "sound";
  }
}

export function writeMode(mode: AlertMode, fromSync = false): void {
  try {
    window.localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* navigation privée : le réglage vaut pour cette page seulement */
  }
  window.dispatchEvent(new CustomEvent<AlertMode>(MODE_EVENT, { detail: mode }));
  if (!fromSync) markPrefsChanged();
}

type AudioCtor = typeof AudioContext;
let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (ctx) return ctx;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Les navigateurs n'autorisent le son qu'après un premier toucher de la personne : on « débloque » le son à ce moment-là. */
export function unlockAudio(): void {
  const c = context();
  if (c && c.state === "suspended") void c.resume().catch(() => undefined);
}

function note(c: AudioContext, freq: number, start: number, length: number, volume: number): void {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

/** Petite clochette à deux notes (si puis mi aigu). Renvoie false si le navigateur refuse (pas encore de toucher, ou pas de son). */
export function playChime(): boolean {
  const c = context();
  if (!c) return false;
  if (c.state === "suspended") {
    void c.resume().catch(() => undefined);
    if (c.state === "suspended") return false;
  }
  const t = c.currentTime + 0.02;
  note(c, 1318.5, t, 0.9, 0.22); // mi 6
  note(c, 1760, t + 0.16, 1.1, 0.18); // la 6
  note(c, 2637, t + 0.16, 0.5, 0.05); // harmonique : timbre de cloche
  return true;
}

/** Alerte complète (son + vibration) sauf en mode silencieux. */
export function alertUser(): void {
  if (readMode() === "silent") return;
  playChime();
  try {
    if ("vibrate" in navigator) navigator.vibrate([180, 90, 180]);
  } catch {
    /* appareil sans vibreur */
  }
}
