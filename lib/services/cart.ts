import { query } from "../db";
import { badRequest } from "../errors";

export async function getCart(userId: string) {
  return query(
    `SELECT c.sku_id, c.qty, s.label, s.price_cents, s.stock, p.id AS product_id, p.name, p.category
       FROM cart_items c JOIN skus s ON s.id = c.sku_id JOIN products p ON p.id = s.product_id
      WHERE c.user_id = $1 ORDER BY p.name`,
    [userId],
  );
}

export async function setCartItem(userId: string, skuId: number, qty: number) {
  if (!Number.isInteger(skuId) || !Number.isInteger(qty) || qty < 0 || qty > 100) throw badRequest("Invalid quantity");
  if (qty === 0) {
    await query("DELETE FROM cart_items WHERE user_id = $1 AND sku_id = $2", [userId, skuId]);
  } else {
    await query(
      `INSERT INTO cart_items (user_id, sku_id, qty) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, sku_id) DO UPDATE SET qty = EXCLUDED.qty`,
      [userId, skuId, qty],
    );
  }
  return getCart(userId);
}
