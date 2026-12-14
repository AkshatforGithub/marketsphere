"use client";
import { useCallback, useEffect, useState } from "react";
import { api, price, useCurrentUser } from "@/lib/client";
import { tileClass } from "@/lib/tiles";

type Sku = { id: number; label: string; price_cents: number; stock: number };
type Product = { id: number; name: string; category: string; skus: Sku[] };

function SkuRow({ sku, onSaved }: { sku: Sku; onSaved: (ok: boolean, m: string) => void }) {
  const [p, setP] = useState((sku.price_cents / 100).toFixed(2));
  const [s, setS] = useState(String(sku.stock));
  const dirty = p !== (sku.price_cents / 100).toFixed(2) || s !== String(sku.stock);
  async function save() {
    try {
      await api(`/api/skus/${sku.id}`, { method: "PATCH", body: JSON.stringify({ priceCents: Math.round(Number(p) * 100), stock: Number(s) }) });
      onSaved(true, `Saved ${sku.label}`);
    } catch (e) { onSaved(false, (e as Error).message); }
  }
  return (
    <tr className="border-t border-slate-100">
      <td className="py-2 pr-2">{sku.label}</td>
      <td className="pr-2"><span className="text-slate-400 mr-1">$</span><input className="input w-24 h-9" value={p} onChange={(e) => setP(e.target.value)} aria-label={`${sku.label} price`} /></td>
      <td className="pr-2"><input className="input w-20 h-9" value={s} onChange={(e) => setS(e.target.value)} aria-label={`${sku.label} stock`} /></td>
      <td className="text-right">{dirty ? <button className="btn h-9" onClick={save}>Save</button> : <span className={`text-xs font-semibold ${sku.stock ? "text-green-700" : "text-red-700"}`}>{sku.stock ? "In stock" : "Sold out"}</span>}</td>
    </tr>
  );
}

const empty = { name: "", category: "", description: "", label: "Standard", price: "", stock: "" };

export default function Seller() {
  const user = useCurrentUser();
  const [products, setProducts] = useState<Product[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => { api<Product[]>("/api/seller/products").then(setProducts).catch((e) => setMsg({ ok: false, text: e.message })); }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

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
      setForm(empty);
      setOpen(false);
      setMsg({ ok: true, text: "Product added" });
      load();
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
  }

  const f = (k: keyof typeof empty, label: string) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="label">{label}</span>
      <input className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
    </label>
  );

  const units = products.reduce((s, p) => s + p.skus.reduce((a, k) => a + k.stock, 0), 0);
  const low = products.flatMap((p) => p.skus).filter((k) => k.stock <= 5).length;

  return (
    <div className="page space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{user?.name ?? "Seller"} catalog</h1>
          <p className="text-slate-500 text-sm">Edit price or stock and save each variant.</p>
        </div>
        <button className="btn" onClick={() => setOpen(!open)}>{open ? "Close" : "+ Add product"}</button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[["Products", products.length], ["Units in stock", units], ["Low stock variants", low]].map(([k, v]) => (
          <div key={k} className="card"><div className="label">{k}</div><div className="text-2xl font-bold mt-1">{v}</div></div>
        ))}
      </div>
      {msg && <p className={`rounded-xl px-4 py-2.5 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
      {open && (
        <form onSubmit={create} className="card grid sm:grid-cols-3 gap-3">
          {f("name", "Product name")}{f("category", "Category")}{f("description", "Description")}
          {f("label", "Variant")}{f("price", "Price ($)")}{f("stock", "Stock")}
          <button className="btn sm:col-span-3">Add product</button>
        </form>
      )}
      <div className="grid md:grid-cols-2 gap-4">
        {products.map((p) => (
          <div key={p.id} className="card">
            <div className="flex items-center gap-3 mb-2">
              <div className={`w-10 h-10 rounded-xl ${tileClass(p.category)}`} />
              <div>
                <div className="font-semibold">{p.name}</div>
                <div className="text-xs text-slate-500 capitalize">{p.category} · from {price(Math.min(...p.skus.map((s) => s.price_cents)))}</div>
              </div>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500"><th className="font-medium py-1">Variant</th><th className="font-medium">Price</th><th className="font-medium">Stock</th><th /></tr></thead>
              <tbody>{p.skus.map((s) => <SkuRow key={`${s.id}-${s.price_cents}-${s.stock}`} sku={s} onSaved={(ok, m) => { setMsg({ ok, text: m }); load(); }} />)}</tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
