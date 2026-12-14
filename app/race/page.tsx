"use client";
import { useState } from "react";
import { price } from "@/lib/client";

type Body = { id?: number; orderId?: number; total?: number; duplicate?: boolean; status?: string; error?: { message: string } };
type Result = { who: string; status: number; body: Body };

async function call(path: string, user: string, body: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-demo-user": user },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as Body };
}

export default function Race() {
  const [results, setResults] = useState<Result[]>([]);
  const [payLog, setPayLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [winner, setWinner] = useState<{ who: string; orderId: number } | null>(null);

  async function race() {
    setBusy(true);
    setResults([]);
    setPayLog([]);
    setWinner(null);
    const sku = await call("/api/race/reset", "admin", {});
    const items = [{ skuId: sku.body.id, qty: 1 }];
    // both requests leave the browser at the same time
    const [a, b] = await Promise.all([
      call("/api/checkout", "alice", { items }),
      call("/api/checkout", "bob", { items }),
    ]);
    const res = [{ who: "alice", ...a }, { who: "bob", ...b }];
    setResults(res);
    const win = res.find((r) => r.status === 200);
    if (win) setWinner({ who: win.who, orderId: win.body.orderId! });
    setBusy(false);
  }

  async function duplicatePayment() {
    if (!winner) return;
    const eventId = `evt_race_${winner.orderId}`;
    const log: string[] = [];
    for (let i = 1; i <= 2; i++) {
      const r = await call(`/api/orders/${winner.orderId}/pay`, winner.who, { eventId });
      log.push(`Send #${i} (${eventId}): ${r.status} ${r.body.duplicate ? "duplicate, ignored" : r.body.status ?? r.body.error?.message}`);
    }
    setPayLog(log);
  }

  return (
    <div className="page space-y-5">
      <h1 className="text-2xl font-bold">Last item race</h1>
      <p className="text-slate-600 max-w-3xl">
        Resets &quot;Limited Edition Vinyl&quot; to 1 unit, then Alice and Bob check out at the same moment.
        Only one order can get the item. Then the same payment event is sent twice and is applied only once.
      </p>
      <div className="flex gap-2">
        <button className="btn" onClick={race} disabled={busy}>{busy ? "Running..." : "Run race"}</button>
        <button className="btn-light" onClick={duplicatePayment} disabled={!winner}>Send duplicate payment</button>
      </div>
      {results.length > 0 && (
        <div className="grid md:grid-cols-2 gap-3">
          {results.map((r) => (
            <div key={r.who} className={`card ${r.status === 200 ? "border-green-400 bg-green-50" : "border-red-300 bg-red-50"}`}>
              <div className="font-semibold capitalize text-lg">{r.who}</div>
              <div className="text-sm">
                {r.status === 200
                  ? `Got it: order #${r.body.orderId} (${price(r.body.total ?? 0)})`
                  : `HTTP ${r.status}: ${r.body.error?.message}`}
              </div>
            </div>
          ))}
        </div>
      )}
      {payLog.length > 0 && (
        <ul className="card text-sm font-mono space-y-1">{payLog.map((l) => <li key={l}>{l}</li>)}</ul>
      )}
    </div>
  );
}
