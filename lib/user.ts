import { query } from "./db";
import { badRequest, forbidden } from "./errors";

export type Role = "customer" | "seller" | "admin";
export type User = { id: string; name: string; role: Role };

export async function currentUser(req: Request): Promise<User> {
  const id = req.headers.get("x-demo-user");
  if (!id) throw badRequest("Pick a user in the header");
  const [user] = await query<User>("SELECT id, name, role FROM users WHERE id = $1", [id]);
  if (!user) throw badRequest("Unknown user");
  return user;
}

export function requireRole(user: User, ...roles: Role[]) {
  if (!roles.includes(user.role)) throw forbidden(`Only ${roles.join("/")} can do this`);
}
