"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { api, price } from "@/lib/client";

type Source = { id: number; name: string; seller: string; price_cents: number };
type Reply = { answer: string; sources: Source[]; mode: "ai" | "catalog" };

export default function Assistant() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    abort.current = new AbortController();
    setLoading(true);
    setError("");
    try {
      setReply(await api<Reply>("/api/assistant", { method: "POST", body: JSON.stringify({ question: q }), signal: abort.current.signal }));
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex-1 bg-indigo-600 text-white rounded-2xl p-6 md:p-7 flex flex-col gap-3.5">
      <h2 className="text-2xl font-bold">Ask the shopping assistant</h2>
      <form onSubmit={ask} className="flex gap-2.5">
        <label className="flex-1 min-w-0 flex items-center gap-2.5 bg-white rounded-xl px-3.5 h-12">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input aria-label="Ask a question" className="flex-1 min-w-0 outline-none text-slate-900 bg-transparent" placeholder="e.g. something warm for winter under $30" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {loading
          ? <button type="button" className="btn-dark h-12" onClick={() => abort.current?.abort()}>Cancel</button>
          : <button className="btn-dark h-12">Ask</button>}
      </form>
      {error && <p className="text-sm text-red-100">{error}</p>}
      {!reply && !error && <p className="text-sm text-indigo-100">Answers come from the live catalog and show which products they used.</p>}
      {reply && (
        <div className="text-sm text-indigo-50 space-y-1.5">
          <p className="whitespace-pre-line">{reply.answer}</p>
          {reply.sources.length > 0 && (
            <p className="text-indigo-200">
              Based on{" "}
              {reply.sources.map((s, i) => (
                <span key={s.id}>{i > 0 && ", "}<Link className="underline text-white" href={`/product/${s.id}`}>{s.name}</Link> ({price(s.price_cents)})</span>
              ))}
              <span className="ml-2 text-xs">· {reply.mode === "ai" ? "AI answer" : "catalog search"}</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
