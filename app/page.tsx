"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Assistant from "@/components/Assistant";
import { api, price } from "@/lib/client";

type Product = { id: number; name: string; category: string; seller_name: string; min_price: number; total_stock: number };

export default function Shop() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat) params.set("category", cat);
    const t = setTimeout(() => {
      setLoading(true);
      api<{ products: Product[]; categories: string[] }>(`/api/products?${params}`)
        .then((d) => { setProducts(d.products); setCats(d.categories); setError(""); })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q, cat]);

  return (
    <div>
      <Assistant />
      <div className="flex gap-2 mb-4">
        <input className="input flex-1" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {error && <p className="text-red-600">{error}</p>}
      {loading && <p className="text-gray-500">Loading...</p>}
      {!loading && !products.length && !error && <p className="text-gray-500">No products found.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {products.map((p) => (
          <Link key={p.id} href={`/product/${p.id}`} className="card hover:shadow">
            <div className="text-xs uppercase text-gray-500">{p.category}</div>
            <div className="font-semibold">{p.name}</div>
            <div className="text-sm text-gray-600">by {p.seller_name}</div>
            <div className="mt-2 flex justify-between text-sm">
              <span>from {price(p.min_price)}</span>
              <span className={p.total_stock ? "text-green-700" : "text-red-600"}>
                {p.total_stock ? `${p.total_stock} in stock` : "Out of stock"}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
