import { handle } from "@/lib/errors";
import { updateSku } from "@/lib/services/seller";
import { currentUser, requireRole } from "@/lib/user";

export const PATCH = handle(async (req, ctx: RouteContext<"/api/skus/[id]">) => {
  const user = await currentUser(req);
  requireRole(user, "seller");
  const { id } = await ctx.params;
  const { priceCents, stock } = await req.json();
  return updateSku(user.id, Number(id), {
    priceCents: priceCents === undefined ? undefined : Number(priceCents),
    stock: stock === undefined ? undefined : Number(stock),
  });
});
