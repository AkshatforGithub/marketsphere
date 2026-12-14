import { describe, it, expect } from "vitest";
import { subtotal, discountAmount, commission, formatPrice } from "@/lib/pricing";
import { canTransition, nextSteps } from "@/lib/orderStatus";

describe("pricing", () => {
  it("sums line totals", () => {
    expect(subtotal([{ priceCents: 1000, qty: 2 }, { priceCents: 499, qty: 1 }])).toBe(2499);
  });
  it("applies percent discount and caps it", () => {
    expect(discountAmount(2000, 10)).toBe(200);
    expect(discountAmount(2000, 0)).toBe(0);
    expect(discountAmount(1000, 100)).toBe(900);
  });
  it("takes 10% commission", () => {
    expect(commission(8999)).toBe(900);
  });
  it("formats cents", () => {
    expect(formatPrice(1999)).toBe("$19.99");
  });
});

describe("order status", () => {
  it("allows the normal flow by the right role", () => {
    expect(canTransition("paid", "shipped", "seller")).toBe(true);
    expect(canTransition("shipped", "delivered", "admin")).toBe(true);
    expect(canTransition("delivered", "return_requested", "customer")).toBe(true);
  });
  it("blocks skips and wrong roles", () => {
    expect(canTransition("placed", "shipped", "seller")).toBe(false);
    expect(canTransition("paid", "shipped", "customer")).toBe(false);
    expect(canTransition("refunded", "paid", "admin")).toBe(false);
  });
  it("lists next steps for a role", () => {
    expect(nextSteps("paid", "seller")).toEqual(["shipped"]);
    expect(nextSteps("paid", "customer")).toEqual([]);
  });
});
