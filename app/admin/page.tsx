"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, price, useCurrentUser } from "@/lib/client";

type Report = {
  summary: { orders: number; payments: number; refunds: number; paid_cents: number; refunded_cents: number };
  sellers: { seller_id: string; seller: string; orders: number; gross_cents: number; commission_cents: number; payout_cents: number }[];
};

export default function Admin() {
  const user = useCurrentUser();
  const [r, setR] = useState<Report | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (user) api<Report>("/api/admin/report").then(setR).catch((e) => setMsg(e.message)); }, [user]);

  if (msg) return <div className="page"><p className="card text-red-600">{msg}</p></div>;
  if (!r) return <div className="page text-slate-500">Loading...</div>;
  const s = r.summary;
  const max = Math.max(1, ...r.sellers.map((x) => x.gross_cents));
  const tiles: [string, string | number, string][] = [
    ["Orders", s.orders, "text-slate-900"], ["Payments", s.payments, "text-slate-900"], ["Refunds", s.refunds, "text-slate-900"],
    ["Collected", price(s.paid_cents), "text-indigo-700"], ["Refunded", price(s.refunded_cents), "text-slate-900"],
  ];
  return (
    <div className="page space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Marketplace report</h1>
          <p className="text-slate-500 text-sm">Live totals from orders, payments and refunds.</p>
        </div>
        <Link href="/orders" className="btn-light">Manage orders →</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {tiles.map(([k, v, c]) => (
          <div key={k} className="card"><div className="label">{k}</div><div className={`text-2xl font-bold mt-1 ${c}`}>{v}</div></div>
        ))}
      </div>
      <div className="card">
        <h2 className="font-semibold text-lg mb-4">Seller settlements <span className="text-slate-500 font-normal text-sm">· 10% commission</span></h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200">
                <th className="font-medium py-2">Seller</th><th className="font-medium">Orders</th><th className="font-medium w-1/3">Gross</th>
                <th className="font-medium pl-6">Commission</th><th className="font-medium text-right">Payout</th>
              </tr>
            </thead>
            <tbody>
              {r.sellers.map((x) => (
                <tr key={x.seller_id} className="border-b border-slate-100">
                  <td className="py-3 font-medium">{x.seller}</td>
                  <td>{x.orders}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full"><div className="h-2 bg-indigo-500 rounded-full" style={{ width: `${(x.gross_cents / max) * 100}%` }} /></div>
                      <span className="w-20 text-right">{price(x.gross_cents)}</span>
                    </div>
                  </td>
                  <td className="text-slate-600 pl-6">{price(x.commission_cents)}</td>
                  <td className="text-right font-semibold">{price(x.payout_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
