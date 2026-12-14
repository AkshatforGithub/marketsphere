import { query } from "../db";
import { notFound } from "../errors";

export type ProductRow = {
  id: number;
  name: string;
  description: string;
  category: string;
  seller_id: string;
  seller_name: string;
  min_price: number;
  total_stock: number;
};

export async function listProducts(opts: { q?: string; category?: string; sellerId?: string } = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.q) {
    params.push(`%${opts.q}%`);
    where.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
  }
  if (opts.category) {
    params.push(opts.category);
    where.push(`p.category = $${params.length}`);
  }
  if (opts.sellerId) {
    params.push(opts.sellerId);
    where.push(`p.seller_id = $${params.length}`);
  }
  return query<ProductRow>(
    `SELECT p.id, p.name, p.description, p.category, p.seller_id, u.name AS seller_name,
            COALESCE(MIN(s.price_cents), 0)::int AS min_price,
            COALESCE(SUM(s.stock), 0)::int AS total_stock
       FROM products p
       JOIN users u ON u.id = p.seller_id
       LEFT JOIN skus s ON s.product_id = p.id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      GROUP BY p.id, u.name
      ORDER BY p.id`,
    params,
  );
}

export async function getProduct(id: number) {
  if (!Number.isInteger(id)) throw notFound("Product not found");
  const [product] = await query<ProductRow>(
    `SELECT p.id, p.name, p.description, p.category, p.seller_id, u.name AS seller_name, 0 AS min_price, 0 AS total_stock
       FROM products p JOIN users u ON u.id = p.seller_id WHERE p.id = $1`,
    [id],
  );
  if (!product) throw notFound("Product not found");
  const skus = await query("SELECT id, label, price_cents, stock FROM skus WHERE product_id = $1 ORDER BY id", [id]);
  const reviews = await query(
    `SELECT r.id, r.rating, r.body, u.name AS user_name, r.created_at
       FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.product_id = $1 ORDER BY r.id DESC`,
    [id],
  );
  return { ...product, skus, reviews };
}

export async function categories() {
  const rows = await query<{ category: string }>("SELECT DISTINCT category FROM products ORDER BY category");
  return rows.map((r) => r.category);
}
