import { query, tx } from "../db";
import { badRequest, forbidden, notFound } from "../errors";

export type NewProduct = { name: string; description?: string; category: string; skus: { label: string; priceCents: number; stock: number }[] };

function checkSku(s: { label: string; priceCents: number; stock: number }) {
  if (!s.label?.trim()) throw badRequest("Variant label is required");
  if (!Number.isInteger(s.priceCents) || s.priceCents <= 0) throw badRequest("Price must be positive");
  if (!Number.isInteger(s.stock) || s.stock < 0) throw badRequest("Stock can't be negative");
}

export async function createProduct(sellerId: string, p: NewProduct) {
  if (!p.name?.trim() || !p.category?.trim()) throw badRequest("Name and category are required");
  if (!p.skus?.length) throw badRequest("Add at least one variant");
  p.skus.forEach(checkSku);
  return tx(async (c) => {
    const { rows: [prod] } = await c.query<{ id: number }>(
      "INSERT INTO products (seller_id, name, description, category) VALUES ($1, $2, $3, $4) RETURNING id",
      [sellerId, p.name.trim(), p.description?.trim() ?? "", p.category.trim().toLowerCase()],
    );
    for (const s of p.skus) {
      await c.query("INSERT INTO skus (product_id, label, price_cents, stock) VALUES ($1, $2, $3, $4)", [
        prod.id, s.label.trim(), s.priceCents, s.stock,
      ]);
    }
    return { id: prod.id };
  });
}

export async function updateSku(sellerId: string, skuId: number, data: { priceCents?: number; stock?: number }) {
  const [owner] = await query<{ seller_id: string }>(
    "SELECT p.seller_id FROM skus s JOIN products p ON p.id = s.product_id WHERE s.id = $1",
    [skuId],
  );
  if (!owner) throw notFound("Variant not found");
  if (owner.seller_id !== sellerId) throw forbidden("You can only edit your own products");
  if (data.priceCents !== undefined && (!Number.isInteger(data.priceCents) || data.priceCents <= 0)) throw badRequest("Price must be positive");
  if (data.stock !== undefined && (!Number.isInteger(data.stock) || data.stock < 0)) throw badRequest("Stock can't be negative");
  const [row] = await query(
    `UPDATE skus SET price_cents = COALESCE($2, price_cents), stock = COALESCE($3, stock)
      WHERE id = $1 RETURNING id, label, price_cents, stock`,
    [skuId, data.priceCents ?? null, data.stock ?? null],
  );
  return row;
}

export async function sellerProducts(sellerId: string) {
  return query(
    `SELECT p.id, p.name, p.category,
            json_agg(json_build_object('id', s.id, 'label', s.label, 'price_cents', s.price_cents, 'stock', s.stock) ORDER BY s.id) AS skus
       FROM products p JOIN skus s ON s.product_id = p.id
      WHERE p.seller_id = $1 GROUP BY p.id ORDER BY p.id`,
    [sellerId],
  );
}
