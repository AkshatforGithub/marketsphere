"use client";
import { useEffect, useState } from "react";
import { USER_KEY, getUser } from "@/lib/client";

type U = { id: string; name: string; role: string };

export default function UserSwitcher() {
  const [users, setUsers] = useState<U[]>([]);
  const [current, setCurrent] = useState("alice");

  useEffect(() => {
    fetch("/api/users").then((r) => r.json()).then((d) => {
      setCurrent(getUser());
      if (Array.isArray(d)) setUsers(d);
    }).catch(() => {});
  }, []);

  function change(id: string) {
    localStorage.setItem(USER_KEY, id);
    setCurrent(id);
    window.location.reload();
  }

  return (
    <label className="text-sm flex items-center gap-2">
      <span className="text-gray-500">Acting as</span>
      <select className="border rounded px-2 py-1" value={current} onChange={(e) => change(e.target.value)}>
        {users.map((u) => (
          <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
        ))}
      </select>
    </label>
  );
}
