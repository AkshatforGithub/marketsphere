import { handle } from "@/lib/errors";
import { addReview } from "@/lib/services/reviews";
import { currentUser, requireRole } from "@/lib/user";

export const POST = handle(async (req, ctx: RouteContext<"/api/products/[id]/reviews">) => {
  const user = await currentUser(req);
  requireRole(user, "customer");
  const { id } = await ctx.params;
  const { rating, body } = await req.json();
  return addReview(user.id, Number(id), Number(rating), String(body ?? ""));
});
