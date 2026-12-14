export type OrderStatus =
  | "placed"
  | "paid"
  | "shipped"
  | "delivered"
  | "return_requested"
  | "refunded"
  | "cancelled";

type Role = "customer" | "seller" | "admin";

// who can move an order from one status to the next
const transitions: Record<string, { to: OrderStatus; roles: Role[] }[]> = {
  placed: [{ to: "cancelled", roles: ["customer", "admin"] }],
  paid: [{ to: "shipped", roles: ["seller", "admin"] }],
  shipped: [{ to: "delivered", roles: ["seller", "admin"] }],
  delivered: [{ to: "return_requested", roles: ["customer"] }],
};

export function canTransition(from: OrderStatus, to: OrderStatus, role: Role): boolean {
  return (transitions[from] ?? []).some((t) => t.to === to && t.roles.includes(role));
}

export function nextSteps(from: OrderStatus, role: Role): OrderStatus[] {
  return (transitions[from] ?? []).filter((t) => t.roles.includes(role)).map((t) => t.to);
}
