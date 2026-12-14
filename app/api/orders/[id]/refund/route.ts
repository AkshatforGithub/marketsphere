import { handle } from "@/lib/errors";
import { refund } from "@/lib/services/orders";
import { currentUser, requireRole } from "@/lib/user";

export const POST = handle(async (req, ctx: RouteContext<"/api/orders/[id]/refund">) => {
  const user = await currentUser(req);
  requireRole(user, "admin");
  const { id } = await ctx.params;
  return refund(Number(id));
});
