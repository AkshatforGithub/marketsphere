import { handle } from "@/lib/errors";
import { categories, listProducts } from "@/lib/services/catalog";
import { createProduct } from "@/lib/services/seller";
import { currentUser, requireRole } from "@/lib/user";

export const GET = handle(async (req) => {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() || undefined;
  const category = url.searchParams.get("category") || undefined;
  return { products: await listProducts({ q, category }), categories: await categories() };
});

export const POST = handle(async (req) => {
  const user = await currentUser(req);
  requireRole(user, "seller");
  return createProduct(user.id, await req.json());
});
