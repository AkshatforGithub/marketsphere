"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, price } from "@/lib/client";

type Item = { sku_id: number; qty: number; label: string; price_cents: number; stock: number; product_id: number; name: string };

export default function Cart() {
  const [items, setItems] = useState<Item[]>([]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { api<Item[]>("/api/cart").then(setItems).catch((e) => setMsg(e.message)); }, []);

  async function setQty(skuId: number, qty: number) {
    try {
      setItems(await api<Item[]>("/api/cart", { method: "POST", body: JSON.stringify({ skuId, qty }) }));
    } catch (e) { setMsg((e as Error).message); }
  }

  async function checkout() {
    setBusy(true);
    setMsg("");
    try {
      const r = await api<{ orderId: number; total: number }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({ discountCode: code || undefined }),
      });
      setItems([]);
      setMsg(`Order #${r.orderId} placed for ${price(r.total)}. Go to Orders to pay.`);
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }

  const total = items.reduce((s, i) => s + i.price_cents * i.qty, 0);

  return (
    <div className="card">
      <h1 className="text-xl font-bold mb-4">Cart</h1>
      {!items.length && <p className="text-gray-500 mb-2">Your cart is empty. <Link className="underline" href="/">Browse products</Link></p>}
      {items.length > 0 && (
        <table className="w-full text-sm mb-4">
          <thead><tr className="text-left border-b"><th>Product</th><th>Price</th><th>Qty</th><th></th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.sku_id} className="border-b">
                <td className="py-2">{i.name} <span className="text-gray-500">({i.label})</span></td>
                <td>{price(i.price_cents)}</td>
                <td>
                  <input className="input w-16" type="number" min={1} value={i.qty} onChange={(e) => setQty(i.sku_id, Number(e.target.value))} />
                </td>
                <td><button className="text-red-600" onClick={() => setQty(i.sku_id, 0)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="font-semibold mr-4">Subtotal {price(total)}</span>
          <input className="input" placeholder="Discount code (WELCOME10)" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn" onClick={checkout} disabled={busy}>Checkout</button>
        </div>
      )}
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </div>
  );
}
