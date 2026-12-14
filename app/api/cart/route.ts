import { handle } from "@/lib/errors";
import { getCart, setCartItem } from "@/lib/services/cart";
import { currentUser, requireRole } from "@/lib/user";

export const GET = handle(async (req) => {
  const user = await currentUser(req);
  return getCart(user.id);
});

export const POST = handle(async (req) => {
  const user = await currentUser(req);
  requireRole(user, "customer");
  const { skuId, qty } = await req.json();
  return setCartItem(user.id, Number(skuId), Number(qty));
});
