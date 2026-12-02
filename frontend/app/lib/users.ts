import { users as catalog } from "../../../shared/catalog.json";

export type Role = "user" | "staff";
export type User = { id: string; username: string; role: Role };

export const users: User[] = catalog.map(({ id, username, role }) => ({
  id, username, role: role === "staff" ? "staff" : "user",
}));
