"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/AppHeader";
import { initials, roleColors, roleHome, setCurrentUser, type DemoUser, type Role } from "@/lib/client";

const groups: { role: Role; label: string; desc: string }[] = [
  { role: "customer", label: "Customers", desc: "Shop, pay and track orders" },
  { role: "seller", label: "Sellers", desc: "Manage catalog and stock" },
  { role: "admin", label: "Marketplace", desc: "Refunds, reports, settlements" },
];

export default function Login() {
  const router = useRouter();
  const [users, setUsers] = useState<DemoUser[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then((d) => (Array.isArray(d) ? setUsers(d) : setError("Could not load accounts")))
      .catch(() => setError("Could not load accounts"));
  }, []);

  function pick(u: DemoUser) {
    setCurrentUser(u);
    router.push(roleHome[u.role]);
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <aside className="lg:w-[440px] bg-indigo-600 text-white p-8 lg:p-14 flex flex-col gap-10 justify-between">
        <div className="flex items-center gap-3 text-xl font-bold">
          <Logo size={40} light />
          MarketSphere
        </div>
        <div className="space-y-4">
          <h1 className="text-4xl lg:text-5xl font-bold leading-tight">One marketplace, many sellers.</h1>
          <p className="text-indigo-100 text-lg leading-relaxed">
            Shop from independent stores, track every order, and see stock and payments stay correct even when two
            buyers want the last item.
          </p>
        </div>
        <div className="flex gap-8 text-indigo-100 text-sm">
          <div><div className="text-2xl font-bold text-white">2</div>sellers</div>
          <div><div className="text-2xl font-bold text-white">12</div>products</div>
          <div><div className="text-2xl font-bold text-white">19</div>variants</div>
        </div>
      </aside>
      <main className="flex-1 bg-slate-50 p-8 lg:p-16 flex flex-col justify-center gap-7">
        <div>
          <h2 className="text-3xl font-bold mb-2">Choose who you are</h2>
          <p className="text-slate-600">Pick a demo account to continue. You can switch any time from the top bar.</p>
        </div>
        {error && <p className="text-red-600">{error}</p>}
        {!users.length && !error && <p className="text-slate-500">Loading accounts...</p>}
        {groups.map((g) => {
          const list = users.filter((u) => u.role === g.role);
          if (!list.length) return null;
          return (
            <section key={g.role} className="space-y-2.5">
              <div className="label">{g.label}</div>
              <div className="grid sm:grid-cols-2 gap-3">
                {list.map((u) => (
                  <button key={u.id} onClick={() => pick(u)}
                    className="flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-slate-200 shadow-sm text-left hover:border-indigo-300 hover:shadow transition cursor-pointer">
                    <span className={`w-11 h-11 rounded-full flex items-center justify-center font-bold ${roleColors[u.role]}`}>{initials(u.name)}</span>
                    <span className="flex-1">
                      <span className="block font-semibold">{u.name}</span>
                      <span className="block text-sm text-slate-500">{g.desc}</span>
                    </span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
