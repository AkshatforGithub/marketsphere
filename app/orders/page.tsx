"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, price, useCurrentUser } from "@/lib/client";
import { statusClass } from "@/lib/tiles";

type Item = { name: string; label: string; qty: number; unit_price_cents: number; seller_id: string };
type Order = { id: number; customer: string; status: string; total_cents: number; discount_cents: number; discount_code: string | null; created_at: string; items: Item[] };
type Action = { label: string; to?: string; kind?: "pay" | "refund"; primary?: boolean };

// actions shown for each role and status (the server checks them again)
const actions: Record<string, Record<string, Action[]>> = {
  customer: {
    placed: [{ label: "Pay now (sandbox)", kind: "pay", primary: true }, { label: "Cancel", to: "cancelled" }],
    delivered: [{ label: "Request return", to: "return_requested" }],
  },
  seller: { paid: [{ label: "Mark shipped", to: "shipped", primary: true }], shipped: [{ label: "Mark delivered", to: "delivered", primary: true }] },
  admin: {
    placed: [{ label: "Cancel", to: "cancelled" }],
    paid: [{ label: "Mark shipped", to: "shipped", primary: true }],
    shipped: [{ label: "Mark delivered", to: "delivered", primary: true }],
    return_requested: [{ label: "Refund", kind: "refund", primary: true }],
  },
};

const steps = ["placed", "paid", "shipped", "delivered"];
const newEventId = (orderId: number) => `evt_${orderId}_${Date.now()}`;

export default function Orders() {
  const user = useCurrentUser();
  const role = user?.role ?? "customer";
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState("all");

  const load = useCallback(() => { api<Order[]>("/api/orders").then(setOrders).catch((e) => setMsg({ ok: false, text: e.message })); }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function run(o: Order, a: Action) {
    setMsg(null);
    try {
      if (a.kind === "pay") {
        const r = await api<{ duplicate: boolean }>(`/api/orders/${o.id}/pay`, { method: "POST", body: JSON.stringify({ eventId: newEventId(o.id) }) });
        setMsg({ ok: true, text: `Order #${o.id} ${r.duplicate ? "payment already received" : "paid"}` });
      } else if (a.kind === "refund") {
        const r = await api<{ amount: number }>(`/api/orders/${o.id}/refund`, { method: "POST" });
        setMsg({ ok: true, text: `Refunded ${price(r.amount)} for order #${o.id}` });
      } else {
        await api(`/api/orders/${o.id}/status`, { method: "POST", body: JSON.stringify({ to: a.to }) });
        setMsg({ ok: true, text: `Order #${o.id} is now ${a.to?.replace("_", " ")}` });
      }
      load();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  }

  const shown = (orders ?? []).filter((o) => filter === "all" || o.status === filter);
  const statuses = ["all", ...new Set((orders ?? []).map((o) => o.status))];

  return (
    <div className="page space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{role === "customer" ? "Your orders" : role === "seller" ? "Orders with your items" : "All orders"}</h1>
          <p className="text-slate-500 text-sm">{orders ? `${orders.length} orders` : "Loading..."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {statuses.map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 h-8 rounded-full text-sm capitalize border cursor-pointer ${filter === s ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200"}`}>
              {s.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>
      {msg && <p className={`rounded-xl px-4 py-2.5 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
      {orders && !orders.length && (
        <div className="card text-slate-500">No orders yet. {role === "customer" && <Link href="/shop" className="text-indigo-600 font-medium">Start shopping →</Link>}</div>
      )}
      <div className="space-y-3">
        {shown.map((o) => {
          const stepIdx = steps.indexOf(o.status);
          return (
            <div key={o.id} className="card space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-lg">Order #{o.id}</span>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${statusClass[o.status]}`}>{o.status.replace("_", " ")}</span>
                  {role !== "customer" && <span className="text-sm text-slate-500">by {o.customer}</span>}
                </div>
                <div className="text-right">
                  {o.discount_cents > 0 && <span className="text-sm text-slate-500 mr-2">{o.discount_code} −{price(o.discount_cents)}</span>}
                  <span className="font-bold text-lg">{price(o.total_cents)}</span>
                </div>
              </div>
              {stepIdx >= 0 && (
                <div className="flex items-center gap-1.5" aria-label={`Progress: ${o.status}`}>
                  {steps.map((s, i) => (
                    <div key={s} className="flex-1">
                      <div className={`h-1.5 rounded-full ${i <= stepIdx ? "bg-indigo-500" : "bg-slate-200"}`} />
                      <div className={`text-xs mt-1 capitalize ${i <= stepIdx ? "text-slate-700" : "text-slate-400"}`}>{s}</div>
                    </div>
                  ))}
                </div>
              )}
              <ul className="text-sm text-slate-700 space-y-0.5">
                {o.items.map((i, idx) => (
                  <li key={idx}>{i.qty} × {i.name} <span className="text-slate-500">({i.label})</span> · {price(i.unit_price_cents)}</li>
                ))}
              </ul>
              {(actions[role]?.[o.status] ?? []).length > 0 && (
                <div className="flex gap-2 pt-1">
                  {actions[role][o.status].map((a) => (
                    <button key={a.label} className={a.primary ? "btn" : "btn-light"} onClick={() => run(o, a)}>{a.label}</button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
