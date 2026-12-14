"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, price, useCurrentUser } from "@/lib/client";
import { tileClass } from "@/lib/tiles";

type Sku = { id: number; label: string; price_cents: number; stock: number };
type Review = { id: number; rating: number; body: string; user_name: string };
type Product = { id: number; name: string; description: string; category: string; seller_name: string; skus: Sku[]; reviews: Review[] };

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const user = useCurrentUser();
  const [p, setP] = useState<Product | null>(null);
  const [skuId, setSkuId] = useState(0);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");

  const load = useCallback(() => {
    api<Product>(`/api/products/${id}`)
      .then((d) => { setP(d); setSkuId((s) => s || d.skus[0]?.id); })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, [id]);
  useEffect(load, [load]);

  async function addToCart() {
    try {
      await api("/api/cart", { method: "POST", body: JSON.stringify({ skuId, qty }) });
      setMsg({ ok: true, text: "Added to cart" });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  }

  async function review(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api(`/api/products/${id}/reviews`, { method: "POST", body: JSON.stringify({ rating, body }) });
      setBody("");
      setMsg({ ok: true, text: "Thanks for the review" });
      load();
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
  }

  if (!p) return <div className="page text-slate-500">{msg?.text || "Loading..."}</div>;
  const sku = p.skus.find((s) => s.id === skuId);
  const avg = p.reviews.length ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length : 0;
  const isCustomer = user?.role === "customer";

  return (
    <div className="page space-y-4">
      <Link href="/shop" className="text-sm text-slate-500 hover:text-slate-900">← Back to shop</Link>
      <div className="grid md:grid-cols-2 gap-6">
        <div className={`rounded-2xl min-h-64 flex items-center justify-center text-sm font-semibold uppercase tracking-widest ${tileClass(p.category)}`}>{p.category}</div>
        <div className="card space-y-4">
          <div>
            <h1 className="text-3xl font-bold">{p.name}</h1>
            <p className="text-slate-500 mt-1">Sold by {p.seller_name}{p.reviews.length > 0 && ` · ★ ${avg.toFixed(1)} (${p.reviews.length})`}</p>
          </div>
          <div className="text-3xl font-bold">{sku ? price(sku.price_cents) : ""}</div>
          <p className="text-slate-700 leading-relaxed">{p.description}</p>
          <div>
            <div className="label mb-2">Variant</div>
            <div className="flex flex-wrap gap-2">
              {p.skus.map((s) => (
                <button key={s.id} onClick={() => setSkuId(s.id)}
                  className={`px-4 h-10 rounded-xl border text-sm cursor-pointer ${s.id === skuId ? "border-indigo-500 bg-indigo-50 text-indigo-800 font-semibold" : "border-slate-200 bg-white"}`}>
                  {s.label}
                </button>
              ))}
            </div>
            {sku && <p className={`text-sm mt-2 font-medium ${sku.stock ? "text-green-700" : "text-red-700"}`}>{sku.stock ? `${sku.stock} in stock` : "Out of stock"}</p>}
          </div>
          {isCustomer && (
            <div className="flex gap-2">
              <input className="input w-20" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label="Quantity" />
              <button className="btn flex-1" onClick={addToCart} disabled={!sku || sku.stock < 1}>Add to cart</button>
            </div>
          )}
          {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text} {msg.ok && msg.text === "Added to cart" && <Link href="/cart" className="underline">View cart</Link>}</p>}
        </div>
      </div>
      <div className="card">
        <h2 className="font-semibold text-lg mb-3">Reviews</h2>
        {!p.reviews.length && <p className="text-sm text-slate-500 mb-3">No reviews yet.</p>}
        <ul className="divide-y divide-slate-100 mb-4">
          {p.reviews.map((r) => (
            <li key={r.id} className="py-3 text-sm">
              <span className="text-amber-500">{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span></span>
              <span className="font-medium ml-2">{r.user_name}</span>
              <p className="text-slate-700 mt-1">{r.body}</p>
            </li>
          ))}
        </ul>
        {isCustomer && (
          <form onSubmit={review} className="flex flex-col sm:flex-row gap-2">
            <select className="input" value={rating} onChange={(e) => setRating(Number(e.target.value))} aria-label="Rating">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
            </select>
            <input className="input flex-1" placeholder="Write a review (after delivery)" value={body} onChange={(e) => setBody(e.target.value)} />
            <button className="btn-light">Post review</button>
          </form>
        )}
      </div>
    </div>
  );
}
