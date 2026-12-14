import type { PoolClient } from "pg";
import { query, tx } from "../db";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import { commission, discountAmount, subtotal } from "../pricing";
import { canTransition, type OrderStatus } from "../orderStatus";
import type { User } from "../user";

export type CheckoutItem = { skuId: number; qty: number };

type SkuRow = { id: number; price_cents: number; stock: number; seller_id: string; label: string; name: string };

export async function checkout(userId: string, items: CheckoutItem[], discountCode?: string) {
  if (!items.length) throw badRequest("Cart is empty");
  for (const i of items) {
    if (!Number.isInteger(i.skuId) || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 100) {
      throw badRequest("Invalid item quantity");
    }
  }

  return tx(async (c) => {
    // lock the sku rows in a fixed order so two checkouts can't both take the last unit
    const ids = items.map((i) => i.skuId).sort((a, b) => a - b);
    const { rows: skus } = await c.query<SkuRow>(
      `SELECT s.id, s.price_cents, s.stock, s.label, p.seller_id, p.name
         FROM skus s JOIN products p ON p.id = s.product_id
        WHERE s.id = ANY($1) ORDER BY s.id FOR UPDATE OF s`,
      [ids],
    );
    const byId = new Map(skus.map((s) => [s.id, s]));

    for (const item of items) {
      const sku = byId.get(item.skuId);
      if (!sku) throw notFound(`Item ${item.skuId} not found`);
      if (sku.stock < item.qty) throw conflict("OUT_OF_STOCK", `${sku.name} (${sku.label}) is out of stock`);
    }

    const sub = subtotal(items.map((i) => ({ priceCents: byId.get(i.skuId)!.price_cents, qty: i.qty })));
    let discount = 0;
    let code: string | null = null;
    if (discountCode) {
      code = discountCode.trim().toUpperCase();
      const { rows } = await c.query<{ percent: number }>(
        "UPDATE discounts SET used = used + 1 WHERE code = $1 AND used < max_uses RETURNING percent",
        [code],
      );
      if (!rows.length) throw conflict("DISCOUNT_UNAVAILABLE", "Discount code is invalid or used up");
      discount = discountAmount(sub, rows[0].percent);
    }

    const { rows: [order] } = await c.query<{ id: number }>(
      `INSERT INTO orders (user_id, subtotal_cents, discount_cents, total_cents, discount_code)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [userId, sub, discount, sub - discount, code],
    );

    for (const item of items) {
      const sku = byId.get(item.skuId)!;
      await c.query("UPDATE skus SET stock = stock - $1 WHERE id = $2", [item.qty, sku.id]);
      await c.query(
        `INSERT INTO order_items (order_id, sku_id, seller_id, qty, unit_price_cents, commission_cents)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [order.id, sku.id, sku.seller_id, item.qty, sku.price_cents, commission(sku.price_cents * item.qty)],
      );
    }

    await c.query("DELETE FROM cart_items WHERE user_id = $1 AND sku_id = ANY($2)", [userId, ids]);
    return { orderId: order.id, total: sub - discount };
  });
}

async function lockOrder(c: PoolClient, orderId: number) {
  if (!Number.isInteger(orderId)) throw notFound("Order not found");
  const { rows } = await c.query<{ id: number; user_id: string; status: OrderStatus; total_cents: number }>(
    "SELECT id, user_id, status, total_cents FROM orders WHERE id = $1 FOR UPDATE",
    [orderId],
  );
  if (!rows.length) throw notFound("Order not found");
  return rows[0];
}

async function restock(c: PoolClient, orderId: number) {
  await c.query(
    `UPDATE skus s SET stock = s.stock + oi.qty FROM order_items oi
      WHERE oi.order_id = $1 AND oi.sku_id = s.id`,
    [orderId],
  );
}

// sandbox payment: the same event id is only ever applied once
export async function pay(userId: string, orderId: number, eventId: string) {
  if (!eventId) throw badRequest("event_id is required");
  return tx(async (c) => {
    const order = await lockOrder(c, orderId);
    if (order.user_id !== userId) throw forbidden("Not your order");

    const { rowCount } = await c.query(
      "INSERT INTO payments (event_id, order_id, amount_cents) VALUES ($1, $2, $3) ON CONFLICT (event_id) DO NOTHING",
      [eventId, orderId, order.total_cents],
    );
    if (!rowCount) return { status: order.status, duplicate: true };
    if (order.status !== "placed") throw conflict("INVALID_STATE", `Order is already ${order.status}`);

    await c.query("UPDATE orders SET status = 'paid' WHERE id = $1", [orderId]);
    return { status: "paid", duplicate: false };
  });
}

export async function changeStatus(user: User, orderId: number, to: OrderStatus) {
  return tx(async (c) => {
    const order = await lockOrder(c, orderId);
    if (user.role === "customer" && order.user_id !== user.id) throw forbidden("Not your order");
    if (user.role === "seller") {
      const { rowCount } = await c.query("SELECT 1 FROM order_items WHERE order_id = $1 AND seller_id = $2", [orderId, user.id]);
      if (!rowCount) throw forbidden("No items of yours in this order");
    }
    if (!canTransition(order.status, to, user.role)) {
      throw conflict("INVALID_STATE", `Can't move order from ${order.status} to ${to}`);
    }
    if (to === "cancelled") await restock(c, orderId);
    await c.query("UPDATE orders SET status = $1 WHERE id = $2", [to, orderId]);
    return { status: to };
  });
}

export async function refund(orderId: number) {
  return tx(async (c) => {
    const order = await lockOrder(c, orderId);
    if (order.status === "refunded") throw conflict("ALREADY_REFUNDED", "Order was already refunded");
    if (order.status !== "return_requested") throw conflict("INVALID_STATE", "Only returned orders can be refunded");

    const { rowCount } = await c.query(
      "INSERT INTO refunds (order_id, amount_cents) VALUES ($1, $2) ON CONFLICT (order_id) DO NOTHING",
      [orderId, order.total_cents],
    );
    if (!rowCount) throw conflict("ALREADY_REFUNDED", "Order was already refunded");

    await restock(c, orderId);
    await c.query("UPDATE orders SET status = 'refunded' WHERE id = $1", [orderId]);
    return { status: "refunded", amount: order.total_cents };
  });
}

export async function listOrders(user: User) {
  const filter =
    user.role === "customer" ? "WHERE o.user_id = $1" :
    user.role === "seller" ? "WHERE oi.seller_id = $1" : "WHERE $1::text IS NOT NULL";
  const rows = await query(
    `SELECT o.id, o.user_id, u.name AS customer, o.status, o.subtotal_cents, o.discount_cents, o.total_cents,
            o.discount_code, o.created_at,
            json_agg(json_build_object('sku_id', oi.sku_id, 'name', p.name, 'label', s.label, 'qty', oi.qty,
                     'unit_price_cents', oi.unit_price_cents, 'seller_id', oi.seller_id) ORDER BY oi.id) AS items
       FROM orders o
       JOIN users u ON u.id = o.user_id
       JOIN order_items oi ON oi.order_id = o.id
       JOIN skus s ON s.id = oi.sku_id
       JOIN products p ON p.id = s.product_id
      ${filter}
      GROUP BY o.id, u.name
      ORDER BY o.id DESC`,
    [user.id],
  );
  return rows;
}
