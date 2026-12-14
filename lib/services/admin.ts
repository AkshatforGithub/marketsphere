import { query } from "../db";

// sales per seller from orders that were paid (and not refunded/cancelled)
export async function settlements() {
  return query(
    `SELECT u.id AS seller_id, u.name AS seller,
            COUNT(DISTINCT x.order_id)::int AS orders,
            COALESCE(SUM(x.qty * x.unit_price_cents), 0)::int AS gross_cents,
            COALESCE(SUM(x.commission_cents), 0)::int AS commission_cents,
            COALESCE(SUM(x.qty * x.unit_price_cents - x.commission_cents), 0)::int AS payout_cents
       FROM users u
       LEFT JOIN (
         SELECT oi.* FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE o.status IN ('paid', 'shipped', 'delivered', 'return_requested')
       ) x ON x.seller_id = u.id
      WHERE u.role = 'seller'
      GROUP BY u.id ORDER BY u.id`,
  );
}


export async function summary() {
  const [row] = await query(
    `SELECT (SELECT COUNT(*) FROM orders)::int AS orders,
            (SELECT COUNT(*) FROM payments)::int AS payments,
            (SELECT COUNT(*) FROM refunds)::int AS refunds,
            (SELECT COALESCE(SUM(amount_cents), 0) FROM payments)::int AS paid_cents,
            (SELECT COALESCE(SUM(amount_cents), 0) FROM refunds)::int AS refunded_cents`,
  );
  return row;
}
