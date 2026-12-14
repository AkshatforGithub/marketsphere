import { handle } from "@/lib/errors";
import { changeStatus } from "@/lib/services/orders";
import { currentUser } from "@/lib/user";

export const POST = handle(async (req, ctx: RouteContext<"/api/orders/[id]/status">) => {
  const user = await currentUser(req);
  const { id } = await ctx.params;
  const { to } = await req.json();
  return changeStatus(user, Number(id), to);
});
