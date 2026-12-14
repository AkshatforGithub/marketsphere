import { handle } from "@/lib/errors";
import { sellerProducts } from "@/lib/services/seller";
import { currentUser, requireRole } from "@/lib/user";

export const GET = handle(async (req) => {
  const user = await currentUser(req);
  requireRole(user, "seller");
  return sellerProducts(user.id);
});
