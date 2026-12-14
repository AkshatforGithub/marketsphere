import { handle } from "@/lib/errors";
import { listOrders } from "@/lib/services/orders";
import { currentUser } from "@/lib/user";

export const GET = handle(async (req) => listOrders(await currentUser(req)));
