import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Affichage sûr du texte de l'assistant : **gras**, listes, et liens [texte](/page) ou [texte](https://…).
 * Rien n'est injecté en HTML : tout passe par React, et seuls les liens internes et https sont acceptés (jamais javascript:).
 */
const TOKEN = /(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\((?:\/(?!\/)[^)\s]*|https:\/\/[^)\s]+)\))/g;

function inline(text: string, onNavigate: () => void, keyBase: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    const key = `${keyBase}-${i}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={key}>{part.slice(2, -2)}</strong>;
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (m) {
      const [, label, href] = m;
      if (href.startsWith("/")) return <Link key={key} href={href} onClick={onNavigate} className="ai-link">{label}</Link>;
      return <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="ai-link">{label}</a>;
    }
    return part;
  });
}

export default function RichText({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = (): void => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(<Tag key={`l${blocks.length}`} className={list.ordered ? "ai-list ai-ol" : "ai-list"}>{list.items.map((it, i) => <li key={i}>{inline(it, onNavigate, `li${blocks.length}-${i}`)}</li>)}</Tag>);
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const b = /^\s*[-*•]\s+(.*)$/.exec(line);
    const n = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (b || n) {
      const ordered = n !== null;
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push((n ?? b)![1]);
    } else {
      flush();
      if (line.trim() !== "") blocks.push(<p key={`p${blocks.length}`}>{inline(line, onNavigate, `p${blocks.length}`)}</p>);
    }
  }
  flush();
  return <>{blocks}</>;
}
