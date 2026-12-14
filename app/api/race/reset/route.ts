import { query } from "@/lib/db";
import { handle } from "@/lib/errors";

// puts the limited vinyl back to exactly one unit for the race demo
export const POST = handle(async () => {
  const [sku] = await query<{ id: number; stock: number }>(
    `UPDATE skus SET stock = 1 WHERE id = (
       SELECT s.id FROM skus s JOIN products p ON p.id = s.product_id
        WHERE p.name = 'Limited Edition Vinyl' ORDER BY s.id LIMIT 1)
     RETURNING id, stock`,
  );
  return sku;
});
