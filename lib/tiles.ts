// colored tiles stand in for product photos
const tiles: Record<string, string> = {
  electronics: "bg-indigo-100 text-indigo-800",
  home: "bg-amber-100 text-amber-800",
  music: "bg-pink-100 text-pink-800",
  clothing: "bg-green-100 text-green-800",
  accessories: "bg-sky-100 text-sky-800",
  sports: "bg-orange-100 text-orange-800",
};

export const tileClass = (category: string) => tiles[category] ?? "bg-slate-100 text-slate-700";

export const statusClass: Record<string, string> = {
  placed: "bg-amber-100 text-amber-800",
  paid: "bg-sky-100 text-sky-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  return_requested: "bg-orange-100 text-orange-800",
  refunded: "bg-slate-200 text-slate-700",
  cancelled: "bg-red-100 text-red-700",
};
