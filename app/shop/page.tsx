"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Assistant from "@/components/Assistant";
import { api, price, useCurrentUser } from "@/lib/client";
import { statusClass, tileClass } from "@/lib/tiles";

type Product = { id: number; name: string; category: string; seller_name: string; min_price: number; total_stock: number };
type Order = { id: number; status: string; items: { name: string }[] };

export default function Shop() {
  const user = useCurrentUser();
  const [products, setProducts] = useState<Product[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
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

  useEffect(() => {
    if (user?.role === "customer") api<Order[]>("/api/orders").then(setOrders).catch(() => {});
  }, [user]);

  return (
    <div className="page space-y-6">
      <div className="flex flex-col md:flex-row gap-5">
        <Assistant />
        {user?.role === "customer" && (
          <aside className="card md:w-72 flex flex-col gap-2.5">
            <div className="label">Your orders</div>
            {!orders.length && <p className="text-sm text-slate-500">No orders yet.</p>}
            {orders.slice(0, 4).map((o) => (
              <Link key={o.id} href="/orders" className="flex justify-between items-center gap-2 text-[15px] hover:text-indigo-700">
                <span className="truncate">#{o.id} {o.items[0]?.name}</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusClass[o.status]}`}>{o.status.replace("_", " ")}</span>
              </Link>
            ))}
            {orders.length > 0 && <Link href="/orders" className="text-sm text-indigo-600 font-medium mt-auto">All orders →</Link>}
          </aside>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {["", ...cats].map((c) => (
          <button key={c || "all"} onClick={() => setCat(c)}
            className={`px-4 h-9 rounded-full text-sm font-medium border capitalize cursor-pointer ${cat === c ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"}`}>
            {c || "All"}
          </button>
        ))}
        <div className="flex-1" />
        <input className="input w-full sm:w-64" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
      </div>

      {error && <p className="text-red-600">{error}</p>}
      {loading && !products.length && <p className="text-slate-500">Loading products...</p>}
      {!loading && !products.length && !error && <p className="text-slate-500">No products match your search.</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map((p) => (
          <Link key={p.id} href={`/product/${p.id}`} className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md hover:border-indigo-200 transition">
            <div className={`h-24 flex items-center justify-center text-xs font-semibold uppercase tracking-wider ${tileClass(p.category)}`}>{p.category}</div>
            <div className="p-4 space-y-1">
              <div className="font-semibold">{p.name}</div>
              <div className="text-sm text-slate-500">{p.seller_name}</div>
              <div className="flex justify-between items-center pt-1">
                <span className="font-bold">{price(p.min_price)}</span>
                <span className={`text-xs font-semibold ${p.total_stock ? "text-green-700" : "text-red-700"}`}>
                  {p.total_stock ? `${p.total_stock} in stock` : "Out of stock"}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
