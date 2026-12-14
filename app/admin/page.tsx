"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, price } from "@/lib/client";

type Report = {
  summary: { orders: number; payments: number; refunds: number; paid_cents: number; refunded_cents: number };
  sellers: { seller_id: string; seller: string; orders: number; gross_cents: number; commission_cents: number; payout_cents: number }[];
};

export default function Admin() {
  const [r, setR] = useState<Report | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api<Report>("/api/admin/report").then(setR).catch((e) => setMsg(e.message)); }, []);

  if (msg) return <p className="text-red-600">{msg}</p>;
  if (!r) return <p className="text-gray-500">Loading...</p>;
  const s = r.summary;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Marketplace report</h1>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[["Orders", s.orders], ["Payments", s.payments], ["Refunds", s.refunds], ["Collected", price(s.paid_cents)], ["Refunded", price(s.refunded_cents)]].map(([k, v]) => (
          <div key={k} className="card"><div className="text-xs text-gray-500">{k}</div><div className="text-lg font-semibold">{v}</div></div>
        ))}
      </div>
      <div className="card">
        <h2 className="font-semibold mb-2">Seller settlements (10% commission)</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left border-b"><th>Seller</th><th>Orders</th><th>Gross</th><th>Commission</th><th>Payout</th></tr></thead>
          <tbody>
            {r.sellers.map((x) => (
              <tr key={x.seller_id} className="border-b">
                <td className="py-1">{x.seller}</td><td>{x.orders}</td><td>{price(x.gross_cents)}</td>
                <td>{price(x.commission_cents)}</td><td>{price(x.payout_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">Manage orders (ship, refund) on the <Link className="underline" href="/orders">Orders</Link> page.</p>
    </div>
  );
}
