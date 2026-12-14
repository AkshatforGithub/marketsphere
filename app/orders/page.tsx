"use client";
import { useCallback, useEffect, useState } from "react";
import { api, getUser, price } from "@/lib/client";

type Item = { name: string; label: string; qty: number; unit_price_cents: number; seller_id: string };
type Order = { id: number; customer: string; status: string; total_cents: number; discount_cents: number; discount_code: string | null; items: Item[] };

// actions shown for each role and status (the server checks them again)
const actions: Record<string, Record<string, { label: string; to?: string; kind?: "pay" | "refund" }[]>> = {
  customer: {
    placed: [{ label: "Pay (sandbox)", kind: "pay" }, { label: "Cancel", to: "cancelled" }],
    delivered: [{ label: "Request return", to: "return_requested" }],
  },
  seller: { paid: [{ label: "Mark shipped", to: "shipped" }], shipped: [{ label: "Mark delivered", to: "delivered" }] },
  admin: {
    placed: [{ label: "Cancel", to: "cancelled" }],
    paid: [{ label: "Mark shipped", to: "shipped" }],
    shipped: [{ label: "Mark delivered", to: "delivered" }],
    return_requested: [{ label: "Refund", kind: "refund" }],
  },
};

const newEventId = (orderId: number) => `evt_${orderId}_${Date.now()}`;

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [role, setRole] = useState("customer");
  const [msg, setMsg] = useState("");

  const load = useCallback(() => { api<Order[]>("/api/orders").then(setOrders).catch((e) => setMsg(e.message)); }, []);

  useEffect(() => {
    fetch("/api/users").then((r) => r.json()).then((users) => {
      const me = users.find((u: { id: string }) => u.id === getUser());
      if (me) setRole(me.role);
    });
    load();
  }, [load]);

  async function run(o: Order, a: { to?: string; kind?: string }) {
    setMsg("");
    try {
      if (a.kind === "pay") {
        const r = await api<{ duplicate: boolean }>(`/api/orders/${o.id}/pay`, { method: "POST", body: JSON.stringify({ eventId: newEventId(o.id) }) });
        setMsg(`Payment for #${o.id}: ${r.duplicate ? "duplicate event ignored" : "paid"}`);
      } else if (a.kind === "refund") {
        const r = await api<{ amount: number }>(`/api/orders/${o.id}/refund`, { method: "POST" });
        setMsg(`Refunded ${price(r.amount)} for #${o.id}`);
      } else {
        await api(`/api/orders/${o.id}/status`, { method: "POST", body: JSON.stringify({ to: a.to }) });
      }
      load();
    } catch (e) { setMsg((e as Error).message); }
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Orders</h1>
      {msg && <p className="mb-3 text-sm">{msg}</p>}
      {!orders.length && <p className="text-gray-500">No orders yet.</p>}
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="card">
            <div className="flex justify-between flex-wrap gap-2">
              <div>
                <span className="font-semibold">Order #{o.id}</span>
                {role !== "customer" && <span className="text-gray-500"> · {o.customer}</span>}
                <span className="ml-2 text-xs px-2 py-0.5 rounded bg-gray-100">{o.status.replace("_", " ")}</span>
              </div>
              <div className="text-sm">
                {o.discount_cents > 0 && <span className="text-gray-500 mr-2">{o.discount_code} −{price(o.discount_cents)}</span>}
                <b>{price(o.total_cents)}</b>
              </div>
            </div>
            <ul className="text-sm text-gray-700 my-2">
              {o.items.map((i, idx) => (
                <li key={idx}>{i.qty} × {i.name} ({i.label}) @ {price(i.unit_price_cents)}</li>
              ))}
            </ul>
            <div className="flex gap-2">
              {(actions[role]?.[o.status] ?? []).map((a) => (
                <button key={a.label} className="btn-light" onClick={() => run(o, a)}>{a.label}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
