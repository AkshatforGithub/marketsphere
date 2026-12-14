import { handle } from "@/lib/errors";
import { pay } from "@/lib/services/orders";
import { currentUser, requireRole } from "@/lib/user";

// sandbox payment event; the same eventId is applied only once
export const POST = handle(async (req, ctx: RouteContext<"/api/orders/[id]/pay">) => {
  const user = await currentUser(req);
  requireRole(user, "customer");
  const { id } = await ctx.params;
  const { eventId } = await req.json();
  return pay(user.id, Number(id), String(eventId ?? ""));
});
