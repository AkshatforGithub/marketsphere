import { query } from "@/lib/db";
import { handle } from "@/lib/errors";

export const GET = handle(async () => query("SELECT id, name, role FROM users ORDER BY role, id"));
