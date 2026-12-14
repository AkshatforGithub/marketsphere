import { handle } from "@/lib/errors";
import { getProduct } from "@/lib/services/catalog";

export const GET = handle(async (_req, ctx: RouteContext<"/api/products/[id]">) => {
  const { id } = await ctx.params;
  return getProduct(Number(id));
});
