import FlashError from "@/components/FlashError";
import AutoRefresh from "@/components/AutoRefresh";
import { createClient } from "@/lib/supabase/server";
import { asRows } from "@/lib/db";
import { formatFcfa } from "@/lib/money";
import { WITHDRAWAL_METHOD_LABELS } from "@/lib/labels";
import type { Withdrawal } from "@/lib/types";
import { processWithdrawal } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Retraits", robots: { index: false } };

const COLS = "id, user_id, amount, method, phone_number, status, note, created_at, processed_at, commission_deducted, fee, express";

export default async function AdminWithdrawals({ searchParams }: { searchParams: { erreur?: string } }) {
  const supabase = createClient();
  const [{ data: p }, { data: h }] = await Promise.all([
    supabase.from("withdrawals").select(COLS).eq("status", "pending").order("express", { ascending: false }).order("created_at"),
    supabase.from("withdrawals").select(COLS).neq("status", "pending").order("processed_at", { ascending: false }).limit(30),
  ]);
  const pending = asRows<Withdrawal>(p);
  const done = asRows<Withdrawal>(h);

  return (
    <div className="space-y-6">
      <FlashError code={searchParams.erreur} />
      <AutoRefresh seconds={30} />
      <h1 className="font-display text-3xl font-bold text-white">Demandes de retrait</h1>
      <section className="glass p-5">
        <p className="label">À traiter ({pending.length})</p>
        {pending.length === 0 ? (
          <p className="text-sm text-zinc-500">Aucune demande en attente.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {pending.map((w) => (
              <li key={w.id} className="space-y-2 py-3 text-sm">
                <p className="text-zinc-200">
                  {w.express && <span className="mr-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-300">⚡ EXPRESS</span>}
                  <span className="font-semibold text-white">À payer : {formatFcfa(w.amount - w.commission_deducted - w.fee)}</span>
                  {(w.commission_deducted > 0 || w.fee > 0) && <span className="text-amber-300"> (demandé {formatFcfa(w.amount)}{w.commission_deducted > 0 ? ` − commission cash ${formatFcfa(w.commission_deducted)}` : ""}{w.fee > 0 ? ` − frais de retrait ${formatFcfa(w.fee)}` : ""})</span>}
                  {" · "}{WITHDRAWAL_METHOD_LABELS[w.method]} · <span className="font-mono">{w.phone_number}</span>{" "}
                  <span className="text-xs text-zinc-500">({new Date(w.created_at).toLocaleString("fr-FR")})</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <form action={processWithdrawal} className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
                    <input type="hidden" name="id" value={w.id} />
                    <input type="hidden" name="result" value="paid" />
                    <input name="note" placeholder="Note (réf. du transfert)" aria-label="Note (référence du transfert)" className="input min-w-0 flex-1 !py-2 sm:!w-52 sm:flex-none" />
                    <button className="btn-jade !px-3 !py-2">Approuver (payé)</button>
                  </form>
                  <form action={processWithdrawal}>
                    <input type="hidden" name="id" value={w.id} />
                    <input type="hidden" name="result" value="failed" />
                    <button className="btn-ghost !px-3 !py-2 text-red-300">Refuser (solde rendu)</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="glass p-5">
        <p className="label">Derniers retraits traités</p>
        <ul className="divide-y divide-white/5 text-sm">
          {done.map((w) => (
            <li key={w.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-zinc-300">
              <span>{w.express ? "⚡ " : ""}{formatFcfa(w.amount)}{w.fee > 0 ? ` (frais ${formatFcfa(w.fee)})` : ""} · {WITHDRAWAL_METHOD_LABELS[w.method]} · {w.phone_number}</span>
              <span className="text-xs text-zinc-500">{w.status === "paid" ? "Payé" : "Refusé"}{w.note ? ` · ${w.note}` : ""}</span>
            </li>
          ))}
          {done.length === 0 && <li className="py-2 text-zinc-500">Rien pour le moment.</li>}
        </ul>
      </section>
    </div>
  );
}
