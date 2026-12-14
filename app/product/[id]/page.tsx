"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, price } from "@/lib/client";

type Sku = { id: number; label: string; price_cents: number; stock: number };
type Review = { id: number; rating: number; body: string; user_name: string };
type Product = { id: number; name: string; description: string; category: string; seller_name: string; skus: Sku[]; reviews: Review[] };

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const [p, setP] = useState<Product | null>(null);
  const [skuId, setSkuId] = useState<number>(0);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");

  const load = useCallback(() => {
    api<Product>(`/api/products/${id}`)
      .then((d) => { setP(d); setSkuId((s) => s || d.skus[0]?.id); })
      .catch((e) => setMsg(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function addToCart() {
    try {
      await api("/api/cart", { method: "POST", body: JSON.stringify({ skuId, qty }) });
      setMsg("Added to cart");
    } catch (e) { setMsg((e as Error).message); }
  }

  async function review(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api(`/api/products/${id}/reviews`, { method: "POST", body: JSON.stringify({ rating, body }) });
      setBody("");
      setMsg("Thanks for the review");
      load();
    } catch (err) { setMsg((err as Error).message); }
  }

  if (!p) return <p className="text-gray-500">{msg || "Loading..."}</p>;
  const sku = p.skus.find((s) => s.id === skuId);

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="card">
        <div className="text-xs uppercase text-gray-500">{p.category}</div>
        <h1 className="text-2xl font-bold">{p.name}</h1>
        <p className="text-sm text-gray-600 mb-3">Sold by {p.seller_name}</p>
        <p className="mb-4">{p.description}</p>
        <div className="flex gap-2 items-center flex-wrap">
          <select className="input" value={skuId} onChange={(e) => setSkuId(Number(e.target.value))}>
            {p.skus.map((s) => (
              <option key={s.id} value={s.id}>{s.label} - {price(s.price_cents)} ({s.stock} left)</option>
            ))}
          </select>
          <input className="input w-16" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          <button className="btn" onClick={addToCart} disabled={!sku || sku.stock < 1}>Add to cart</button>
        </div>
        {msg && <p className="text-sm mt-3">{msg}</p>}
      </div>
      <div className="card">
        <h2 className="font-semibold mb-2">Reviews</h2>
        {!p.reviews.length && <p className="text-sm text-gray-500">No reviews yet.</p>}
        <ul className="space-y-2 mb-4">
          {p.reviews.map((r) => (
            <li key={r.id} className="text-sm border-b pb-2">
              <span className="font-medium">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> {r.user_name}
              <p>{r.body}</p>
            </li>
          ))}
        </ul>
        <form onSubmit={review} className="space-y-2">
          <select className="input" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
          </select>
          <textarea className="input w-full" rows={2} placeholder="Write a review" value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="btn-light">Post review</button>
        </form>
      </div>
    </div>
  );
}
