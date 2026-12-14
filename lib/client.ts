"use client";
import { useSyncExternalStore } from "react";

export type Role = "customer" | "seller" | "admin";
export type DemoUser = { id: string; name: string; role: Role };

const USER_KEY = "demo-user";
const EVENT = "demo-user-change";

function read(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(USER_KEY);
}

export function getUser(): string {
  const raw = read();
  if (!raw) return "";
  try {
    return (JSON.parse(raw) as DemoUser).id;
  } catch {
    return "";
  }
}

export function setCurrentUser(user: DemoUser | null) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// undefined while on the server / before hydration, null when nobody is picked
export function useCurrentUser(): DemoUser | null | undefined {
  const raw = useSyncExternalStore(subscribe, read, () => undefined as unknown as string | null);
  if (raw === undefined) return undefined;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as DemoUser;
  } catch {
    return null;
  }
}

export const roleHome: Record<Role, string> = { customer: "/shop", seller: "/seller", admin: "/admin" };

export const roleColors: Record<Role, string> = {
  customer: "bg-indigo-100 text-indigo-800",
  seller: "bg-green-100 text-green-800",
  admin: "bg-amber-100 text-amber-800",
};

export function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", "x-demo-user": getUser(), ...(init.headers ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message ?? `Request failed (${res.status})`);
  return data as T;
}

export const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;
