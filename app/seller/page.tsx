"use client";
import { useCallback, useEffect, useState } from "react";
import { api, price } from "@/lib/client";

type Sku = { id: number; label: string; price_cents: number; stock: number };
type Product = { id: number; name: string; category: string; skus: Sku[] };

function SkuRow({ sku, onSaved }: { sku: Sku; onSaved: (m: string) => void }) {
  const [p, setP] = useState((sku.price_cents / 100).toFixed(2));
  const [s, setS] = useState(String(sku.stock));
  async function save() {
    try {
      await api(`/api/skus/${sku.id}`, {
        method: "PATCH",
        body: JSON.stringify({ priceCents: Math.round(Number(p) * 100), stock: Number(s) }),
      });
      onSaved(`Saved ${sku.label}`);
    } catch (e) { onSaved((e as Error).message); }
  }
  return (
    <tr className="border-b">
      <td className="py-1">{sku.label}</td>
      <td>$<input className="input w-20" value={p} onChange={(e) => setP(e.target.value)} /></td>
      <td><input className="input w-16" value={s} onChange={(e) => setS(e.target.value)} /></td>
      <td><button className="btn-light" onClick={save}>Save</button></td>
    </tr>
  );
}

export default function Seller() {
  const [products, setProducts] = useState<Product[]>([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({ name: "", category: "", description: "", label: "Standard", price: "", stock: "" });

  const load = useCallback(() => { api<Product[]>("/api/seller/products").then(setProducts).catch((e) => setMsg(e.message)); }, []);
  useEffect(load, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/products", {
        method: "POST",
        body: JSON.stringify({
          name: form.name, category: form.category, description: form.description,
          skus: [{ label: form.label, priceCents: Math.round(Number(form.price) * 100), stock: Number(form.stock) }],
        }),
      });
      setForm({ name: "", category: "", description: "", label: "Standard", price: "", stock: "" });
      setMsg("Product added");
      load();
    } catch (err) { setMsg((err as Error).message); }
  }

  const f = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Seller catalog</h1>
      {msg && <p className="text-sm">{msg}</p>}
      <form onSubmit={create} className="card grid grid-cols-2 md:grid-cols-3 gap-2">
        <input className="input" placeholder="Product name" {...f("name")} />
        <input className="input" placeholder="Category" {...f("category")} />
        <input className="input" placeholder="Description" {...f("description")} />
        <input className="input" placeholder="Variant label" {...f("label")} />
        <input className="input" placeholder="Price ($)" {...f("price")} />
        <input className="input" placeholder="Stock" {...f("stock")} />
        <button className="btn col-span-2 md:col-span-1">Add product</button>
      </form>
      {products.map((p) => (
        <div key={p.id} className="card">
          <div className="font-semibold">{p.name} <span className="text-xs text-gray-500">{p.category}</span></div>
          <table className="w-full text-sm mt-2">
            <thead><tr className="text-left border-b"><th>Variant</th><th>Price</th><th>Stock</th><th></th></tr></thead>
            <tbody>{p.skus.map((s) => <SkuRow key={s.id} sku={s} onSaved={(m) => { setMsg(m); load(); }} />)}</tbody>
          </table>
        </div>
      ))}
      <p className="text-xs text-gray-500">Prices shown as {price(100)} = 100 cents.</p>
    </div>
  );
}
