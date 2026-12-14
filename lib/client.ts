"use client";

export const USER_KEY = "demo-user";

export function getUser(): string {
  if (typeof window === "undefined") return "alice";
  return localStorage.getItem(USER_KEY) || "alice";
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
