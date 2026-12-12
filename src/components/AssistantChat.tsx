"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLang, useT } from "@/components/LangProvider";
import MiniProduct from "@/components/MiniProduct";
import RichText from "@/components/RichText";
import type { LiteProduct } from "@/lib/liteProduct";

interface Msg {
  id: number;
  role: "user" | "assistant";
  text: string;
  products?: LiteProduct[];
  sources?: { title: string; url: string }[];
  notice?: "fallback" | "limit";
}

const STORE = "kddf-ai-chat-v1";
const MAX_INPUT = 2000;

/** Assistant IA de KDDF Market : fenêtre de discussion (tiroir sur téléphone, fenêtre sur ordinateur). */
export default function AssistantChat({ prefill, onClose }: { prefill?: string; onClose: () => void }) {
  const tr = useT();
  const lang = useLang();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(prefill ?? "");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const nextId = useRef(1);

  // Reprend la conversation en cours (mémorisée seulement le temps de la visite)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORE);
      if (raw) {
        const saved = JSON.parse(raw) as Msg[];
        if (Array.isArray(saved)) {
          setMessages(saved.slice(-30));
          nextId.current = saved.reduce((m, x) => Math.max(m, x.id), 0) + 1;
        }
      }
    } catch { /* stockage indisponible : on repart d'une conversation vide */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-30))); } catch { /* ignoré */ }
  }, [messages, ready]);

  // Défilement vers le dernier message ; fermeture avec Échap ; pas de défilement de la page derrière
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!window.matchMedia("(pointer: coarse)").matches) areaRef.current?.focus(); // sur téléphone, le clavier ne s'ouvre pas tout seul
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; abortRef.current?.abort(); };
  }, [onClose]);

  // Hauteur du champ qui suit le texte (jusqu'à 5 lignes)
  useEffect(() => {
    const a = areaRef.current;
    if (!a) return;
    a.style.height = "auto";
    a.style.height = `${Math.min(a.scrollHeight, 120)}px`;
  }, [input]);

  const send = useCallback(async (raw: string): Promise<void> => {
    const text = raw.trim().slice(0, MAX_INPUT);
    if (!text || busy) return;
    const userMsg: Msg = { id: nextId.current++, role: "user", text };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang, messages: history.slice(-10).map((m) => ({ role: m.role, content: m.text })) }),
        signal: ctrl.signal,
      });
      const data = (await res.json().catch(() => null)) as { reply?: string; error?: string; products?: LiteProduct[]; sources?: { title: string; url: string }[]; fallback?: boolean; reason?: string } | null;
      const reply = res.ok && data?.reply ? data.reply : data?.error ?? tr("ai.error");
      const notice = res.ok && data?.fallback ? (data.reason === "limit" ? "limit" : "fallback") : undefined;
      setMessages((m) => [...m, { id: nextId.current++, role: "assistant", text: reply, products: res.ok ? data?.products ?? [] : [], sources: res.ok ? data?.sources ?? [] : [], notice }]);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setMessages((m) => [...m, { id: nextId.current++, role: "assistant", text: tr("ai.error") }]);
    } finally {
      setBusy(false);
    }
  }, [busy, messages, lang, tr]);

  async function copy(m: Msg): Promise<void> {
    try {
      await navigator.clipboard.writeText(m.text.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1"));
      setCopied(m.id);
      window.setTimeout(() => setCopied((c) => (c === m.id ? null : c)), 1800);
    } catch { /* copie refusée par le navigateur : rien à faire */ }
  }

  function reset(): void {
    abortRef.current?.abort();
    setBusy(false);
    setMessages([]);
    try { sessionStorage.removeItem(STORE); } catch { /* ignoré */ }
  }

  const suggestions = [tr("ai.s1"), tr("ai.s2"), tr("ai.s3"), tr("ai.s4")];

  return createPortal(
    <div className="sheet-root" role="presentation">
      <div className="sheet-scrim" onClick={onClose} />
      <section role="dialog" aria-modal="true" aria-label={tr("ai.title")} className="sheet ai-sheet">
        <header className="sheet-head">
          <span className="ai-avatar" aria-hidden="true">✨</span>
          <div className="min-w-0 flex-1">
            <h2 className="sheet-title">{tr("ai.title")}</h2>
            <p className="sheet-sub"><span className="ai-online" aria-hidden="true" /> {tr("ai.subtitle")}</p>
          </div>
          {messages.length > 0 && <button type="button" className="sheet-icon" onClick={reset} title={tr("ai.clear")} aria-label={tr("ai.clear")}>↺</button>}
          <button type="button" className="sheet-icon" onClick={onClose} aria-label={tr("ai.close")}>✕</button>
        </header>

        <div ref={listRef} className="ai-list-wrap" aria-live="polite">
          <div className="ai-bubble ai-bot"><p>{tr("ai.welcome")}</p></div>
          {messages.map((m) => (
            <div key={m.id} className={m.role === "user" ? "ai-row-user" : "ai-row-bot"}>
              <div className={`ai-bubble ${m.role === "user" ? "ai-me" : "ai-bot"}`}>
                {m.role === "user" ? <p>{m.text}</p> : <RichText text={m.text} onNavigate={onClose} />}
              </div>
              {m.role === "assistant" && m.notice && <p className="ai-notice">{tr(m.notice === "limit" ? "ai.fallbackLimit" : "ai.fallback")}</p>}
              {m.sources && m.sources.length > 0 && (
                <p className="ai-sources">{tr("ai.sources")} : {m.sources.map((x, i) => <span key={x.url}>{i > 0 ? " · " : ""}<a href={x.url} target="_blank" rel="noopener noreferrer" className="ai-link">{x.title}</a></span>)}</p>
              )}
              {m.role === "assistant" && !m.notice && m.text.length > 120 && (
                <button type="button" className="ai-copy" onClick={() => void copy(m)}>{copied === m.id ? tr("ai.copied") : `⧉ ${tr("ai.copy")}`}</button>
              )}
              {m.products && m.products.length > 0 && (
                <div className="ai-products">{m.products.map((p) => <MiniProduct key={p.id} p={p} onNavigate={onClose} />)}</div>
              )}
            </div>
          ))}
          {busy && (
            <div className="ai-bubble ai-bot ai-typing" role="status" aria-label={tr("ai.thinking")}><i /><i /><i /></div>
          )}
          {messages.length === 0 && (
            <div className="ai-chips">
              {suggestions.map((s) => <button key={s} type="button" className="ai-chip" onClick={() => void send(s)}>{s}</button>)}
            </div>
          )}
        </div>

        <footer className="sheet-foot">
          <form className="ai-form" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
            <textarea
              ref={areaRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(input); } }}
              rows={1}
              placeholder={tr("ai.placeholder")}
              aria-label={tr("ai.placeholder")}
              enterKeyHint="send"
              className="ai-input"
            />
            <button type="submit" className="ai-send" disabled={busy || input.trim() === ""} aria-label={tr("ai.send")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>
          <p className="ai-note">{tr("ai.note")} <Link href="/support" onClick={onClose} className="ai-link">{tr("ai.human")}</Link></p>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
