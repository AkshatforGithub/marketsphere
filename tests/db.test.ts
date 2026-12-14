import { readFileSync } from "node:fs";
import dotenv from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

dotenv.config({ path: [".env.local", ".env"], quiet: true });
const hasDb = !!process.env.DATABASE_URL;

describe.skipIf(!hasDb)("commerce rules against Postgres", async () => {
  const { pool, query } = await import("@/lib/db");
  const orders = await import("@/lib/services/orders");
  const seller = await import("@/lib/services/seller");
  const admin = { id: "admin", name: "Admin", role: "admin" as const };
  const sellerB = { id: "seller-b", name: "Urban Threads", role: "seller" as const };
  const alice = { id: "alice", name: "Alice", role: "customer" as const };

  beforeAll(async () => {
    await pool.query(readFileSync("db/schema.sql", "utf8"));
    await pool.query(readFileSync("db/seed.sql", "utf8"));
  });
  afterAll(async () => {
    await pool.query(readFileSync("db/schema.sql", "utf8"));
    await pool.query(readFileSync("db/seed.sql", "utf8"));
    await pool.end();
  });

  async function vinylSku() {
    const [row] = await query<{ id: number }>(
      "SELECT s.id FROM skus s JOIN products p ON p.id = s.product_id WHERE p.name = 'Limited Edition Vinyl'",
    );
    return row.id;
  }

  it("only one of two concurrent buyers gets the last item", async () => {
    const skuId = await vinylSku();
    const results = await Promise.allSettled([
      orders.checkout("alice", [{ skuId, qty: 1 }]),
      orders.checkout("bob", [{ skuId, qty: 1 }]),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const failed = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(failed.reason.code).toBe("OUT_OF_STOCK");
    const [{ stock }] = await query<{ stock: number }>("SELECT stock FROM skus WHERE id = $1", [skuId]);
    expect(stock).toBe(0);
  });

  it("applies a duplicate payment event only once", async () => {
    const { orderId } = await orders.checkout("alice", [{ skuId: 5, qty: 1 }]);
    const first = await orders.pay("alice", orderId, "evt_dup_1");
    const second = await orders.pay("alice", orderId, "evt_dup_1");
    expect(first).toEqual({ status: "paid", duplicate: false });
    expect(second.duplicate).toBe(true);
    const rows = await query("SELECT * FROM payments WHERE order_id = $1", [orderId]);
    expect(rows).toHaveLength(1);
  });

  it("refunds once and restores stock", async () => {
    const [{ stock: before }] = await query<{ stock: number }>("SELECT stock FROM skus WHERE id = 6");
    const { orderId } = await orders.checkout("alice", [{ skuId: 6, qty: 2 }]);
    await orders.pay("alice", orderId, `evt_ref_${orderId}`);
    await orders.changeStatus(admin, orderId, "shipped");
    await orders.changeStatus(admin, orderId, "delivered");
    await orders.changeStatus(alice, orderId, "return_requested");
    await orders.refund(orderId);
    await expect(orders.refund(orderId)).rejects.toMatchObject({ code: "ALREADY_REFUNDED" });
    const [{ stock: after }] = await query<{ stock: number }>("SELECT stock FROM skus WHERE id = 6");
    expect(after).toBe(before);
  });

  it("limits a one-use discount code to a single order", async () => {
    const a = await orders.checkout("alice", [{ skuId: 10, qty: 1 }], "FLASH50");
    expect(a.total).toBe(1000);
    await expect(orders.checkout("bob", [{ skuId: 10, qty: 1 }], "FLASH50")).rejects.toMatchObject({ code: "DISCOUNT_UNAVAILABLE" });
  });

  it("stops a seller editing another seller's product", async () => {
    await expect(seller.updateSku(sellerB.id, 1, { stock: 0 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects skipping order states", async () => {
    const { orderId } = await orders.checkout("bob", [{ skuId: 11, qty: 1 }]);
    await expect(orders.changeStatus(sellerB, orderId, "shipped")).rejects.toMatchObject({ code: "INVALID_STATE" });
  });
});
