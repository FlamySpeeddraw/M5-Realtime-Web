import { users as catalog } from "../../../shared/catalog.json";

export type Role = "user" | "staff";
export type User = { id: string; username: string; role: Role };
type DemoAccount = User & { password: string };

export const users: User[] = catalog.map(({ id, username, role }) => ({
  id, username, role: role === "staff" ? "staff" : "user",
}));

// Accès de démonstration côté interface.
export const accounts: DemoAccount[] = users.map((user) => ({
  ...user, password: user.username.toLowerCase() + "123",
}));
