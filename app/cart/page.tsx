"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, price } from "@/lib/client";
import { tileClass } from "@/lib/tiles";

type Item = { sku_id: number; qty: number; label: string; price_cents: number; stock: number; product_id: number; name: string; category?: string };

export default function Cart() {
  const [items, setItems] = useState<Item[]>([]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api<Item[]>("/api/cart").then(setItems).catch((e) => setMsg({ ok: false, text: e.message })); }, []);

  async function setQty(skuId: number, qty: number) {
    try {
      setItems(await api<Item[]>("/api/cart", { method: "POST", body: JSON.stringify({ skuId, qty }) }));
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  }

  async function checkout() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ orderId: number; total: number }>("/api/checkout", { method: "POST", body: JSON.stringify({ discountCode: code || undefined }) });
      setItems([]);
      setMsg({ ok: true, text: `Order #${r.orderId} placed for ${price(r.total)}.` });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy(false);
  }

  const total = items.reduce((s, i) => s + i.price_cents * i.qty, 0);

  return (
    <div className="page">
      <h1 className="text-2xl font-bold mb-5">Your cart</h1>
      <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="card p-0 overflow-hidden">
          {!items.length && (
            <p className="p-6 text-slate-500">
              {msg?.ok ? "Your order is in." : "Your cart is empty."} <Link className="text-indigo-600 font-medium" href={msg?.ok ? "/orders" : "/shop"}>{msg?.ok ? "Go to orders →" : "Browse products →"}</Link>
            </p>
          )}
          <ul className="divide-y divide-slate-100">
            {items.map((i) => (
              <li key={i.sku_id} className="flex items-center gap-4 p-4">
                <div className={`w-14 h-14 rounded-xl shrink-0 ${tileClass(i.category ?? "")}`} />
                <div className="flex-1 min-w-0">
                  <Link href={`/product/${i.product_id}`} className="font-semibold hover:text-indigo-700">{i.name}</Link>
                  <div className="text-sm text-slate-500">{i.label} · {price(i.price_cents)}</div>
                </div>
                <input className="input w-16" type="number" min={1} value={i.qty} onChange={(e) => setQty(i.sku_id, Number(e.target.value))} aria-label={`Quantity of ${i.name}`} />
                <div className="w-20 text-right font-semibold">{price(i.price_cents * i.qty)}</div>
                <button className="text-slate-400 hover:text-red-600 cursor-pointer" onClick={() => setQty(i.sku_id, 0)} aria-label={`Remove ${i.name}`}>✕</button>
              </li>
            ))}
          </ul>
        </div>
        <div className="card space-y-4">
          <div className="flex justify-between text-lg"><span>Subtotal</span><span className="font-bold">{price(total)}</span></div>
          <div>
            <label className="label block mb-1.5" htmlFor="code">Discount code</label>
            <input id="code" className="input w-full" placeholder="WELCOME10" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <button className="btn w-full h-11" onClick={checkout} disabled={busy || !items.length}>{busy ? "Placing order..." : "Checkout"}</button>
          {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
          <p className="text-xs text-slate-500">Stock is reserved when you check out. Pay from the Orders page.</p>
        </div>
      </div>
    </div>
  );
}
