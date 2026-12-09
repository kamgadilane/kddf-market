/** Petit « bus » d'événements : n'importe quel bouton du site peut ouvrir l'assistant IA ou la recherche par image. */
export const FAB_EVENT = "kddf:fab";

export type FabAction = { type: "assistant"; prefill?: string } | { type: "visual" };

function emit(detail: FabAction): void {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<FabAction>(FAB_EVENT, { detail }));
}

export function openAssistant(prefill?: string): void {
  emit({ type: "assistant", prefill });
}

export function openVisualSearch(): void {
  emit({ type: "visual" });
}
