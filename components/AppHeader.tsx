"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { initials, roleColors, setCurrentUser, useCurrentUser, type Role } from "@/lib/client";

const navByRole: Record<Role, [string, string][]> = {
  customer: [["/shop", "Shop"], ["/orders", "Orders"], ["/race", "Race demo"]],
  seller: [["/seller", "My catalog"], ["/orders", "Orders"], ["/shop", "Storefront"]],
  admin: [["/admin", "Report"], ["/orders", "Orders"], ["/shop", "Storefront"], ["/race", "Race demo"]],
};

export function Logo({ size = 32, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className={`flex items-center justify-center rounded-lg ${light ? "bg-white" : "bg-indigo-600"}`} style={{ width: size, height: size }}>
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke={light ? "#4f46e5" : "white"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9l1.5-5h15L21 9" /><path d="M4 9v11h16V9" /><path d="M9 20v-6h6v6" />
      </svg>
    </span>
  );
}

export default function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useCurrentUser();

  useEffect(() => {
    if (pathname !== "/" && user === null) router.replace("/");
  }, [pathname, user, router]);

  if (pathname === "/" || !user) return null;

  function switchUser() {
    setCurrentUser(null);
    router.push("/");
  }

  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center gap-3 md:gap-6">
        <Link href={navByRole[user.role][0][0]} className="flex items-center gap-2.5 font-bold text-lg shrink-0">
          <Logo /> <span className="hidden sm:inline">MarketSphere</span>
        </Link>
        <nav className="flex gap-4 md:gap-5 text-sm md:text-[15px] font-medium overflow-x-auto whitespace-nowrap">
          {navByRole[user.role].map(([href, label]) => (
            <Link key={href} href={href} className={pathname.startsWith(href) ? "text-indigo-600" : "text-slate-600 hover:text-slate-900"}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex-1" />
        {user.role === "customer" && (
          <Link href="/cart" aria-label="Cart" className={`w-11 h-11 rounded-xl border flex items-center justify-center ${pathname === "/cart" ? "border-indigo-300 bg-indigo-50" : "border-slate-200"}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M3 4h2l2.5 11h11L21 8H6.5" />
            </svg>
          </Link>
        )}
        <button onClick={switchUser} className="flex items-center gap-2.5 rounded-full border border-slate-200 pl-1.5 pr-3 py-1.5 hover:bg-slate-50" title="Switch user">
          <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${roleColors[user.role]}`}>{initials(user.name)}</span>
          <span className="hidden md:flex flex-col leading-tight text-left">
            <span className="text-sm font-semibold">{user.name}</span>
            <span className="text-xs text-slate-500 capitalize">{user.role} · Switch</span>
          </span>
        </button>
      </div>
    </header>
  );
}
