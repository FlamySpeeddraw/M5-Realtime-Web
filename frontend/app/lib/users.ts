export type Role = "user" | "staff";
export type User = { id: string; username: string; role: Role };
type DemoAccount = User & { password: string };

// Comptes de démonstration uniquement, sans serveur d'authentification.
export const accounts: DemoAccount[] = [
  { id: "1", username: "Sacha", password: "sacha123", role: "staff" },
  { id: "2", username: "Emma", password: "emma123", role: "user" },
  { id: "3", username: "Lucas", password: "lucas123", role: "user" },
  { id: "4", username: "Jade", password: "jade123", role: "staff" },
];

export const users: User[] = accounts.map(({ id, username, role }) => ({ id, username, role }));