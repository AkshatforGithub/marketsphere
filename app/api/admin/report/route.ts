import { handle } from "@/lib/errors";
import { settlements, summary } from "@/lib/services/admin";
import { currentUser, requireRole } from "@/lib/user";

export const GET = handle(async (req) => {
  requireRole(await currentUser(req), "admin");
  return { summary: await summary(), sellers: await settlements() };
});
