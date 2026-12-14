import { query } from "../db";
import { badRequest, conflict, forbidden } from "../errors";

export async function addReview(userId: string, productId: number, rating: number, body: string) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest("Rating must be 1 to 5");
  if ((body ?? "").length > 1000) throw badRequest("Review is too long");
  // only customers who received the product can review it
  const bought = await query(
    `SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN skus s ON s.id = oi.sku_id
      WHERE o.user_id = $1 AND s.product_id = $2 AND o.status IN ('delivered', 'return_requested', 'refunded') LIMIT 1`,
    [userId, productId],
  );
  if (!bought.length) throw forbidden("You can review a product after it is delivered");
  const rows = await query(
    `INSERT INTO reviews (product_id, user_id, rating, body) VALUES ($1, $2, $3, $4)
     ON CONFLICT (product_id, user_id) DO NOTHING RETURNING id`,
    [productId, userId, rating, (body ?? "").trim()],
  );
  if (!rows.length) throw conflict("ALREADY_REVIEWED", "You already reviewed this product");
  return rows[0];
}
