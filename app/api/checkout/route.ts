import { handle } from "@/lib/errors";
import { getCart } from "@/lib/services/cart";
import { checkout, type CheckoutItem } from "@/lib/services/orders";
import { currentUser, requireRole } from "@/lib/user";

// body: { discountCode?, items? } - without items the user's cart is used
export const POST = handle(async (req) => {
  const user = await currentUser(req);
  requireRole(user, "customer");
  const body = await req.json().catch(() => ({}));
  let items: CheckoutItem[] = Array.isArray(body.items)
    ? body.items.map((i: { skuId: unknown; qty: unknown }) => ({ skuId: Number(i.skuId), qty: Number(i.qty) }))
    : (await getCart(user.id)).map((r) => ({ skuId: Number(r.sku_id), qty: Number(r.qty) }));
  items = items.filter((i) => i.qty > 0);
  return checkout(user.id, items, body.discountCode || undefined);
});
