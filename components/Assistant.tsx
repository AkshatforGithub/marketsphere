"use client";
import Link from "next/link";
import { useState } from "react";
import { api, price } from "@/lib/client";

type Source = { id: number; name: string; seller: string; price_cents: number };
type Reply = { answer: string; sources: Source[]; mode: "ai" | "catalog" };

export default function Assistant() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState("");

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    setError("");
    try {
      setReply(await api<Reply>("/api/assistant", { method: "POST", body: JSON.stringify({ question: q }) }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card mb-6">
      <h2 className="font-semibold mb-2">Shopping assistant</h2>
      <form onSubmit={ask} className="flex gap-2">
        <input className="input flex-1" placeholder="e.g. something warm for winter under $30" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn" disabled={loading}>{loading ? "Thinking..." : "Ask"}</button>
      </form>
      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
      {reply && (
        <div className="mt-3 text-sm">
          <p className="whitespace-pre-line">{reply.answer}</p>
          {reply.sources.length > 0 && (
            <p className="text-gray-500 mt-2">
              Based on:{" "}
              {reply.sources.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && ", "}
                  <Link className="underline" href={`/product/${s.id}`}>{s.name}</Link> ({price(s.price_cents)})
                </span>
              ))}
              <span className="ml-2 text-xs">[{reply.mode === "ai" ? "AI answer" : "catalog search"}]</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
