import { users, type User } from "./users";

export type UserStyle = {
  user: User;
  backgroundColor: string;
  color: string;
};

const colors: Record<string, Pick<UserStyle, "backgroundColor" | "color">> = {
  "1": { backgroundColor: "#42405e", color: "#d4c5ff" },
  "2": { backgroundColor: "#3e4e49", color: "#b9dbc9" },
  "3": { backgroundColor: "#3b4b60", color: "#b7cdeb" },
  "4": { backgroundColor: "#574340", color: "#ebc1ad" },
};

export const userStyles: Record<string, UserStyle> = Object.fromEntries(
  users.map((user) => [user.id, {
    user,
    ...(colors[user.id] ?? { backgroundColor: "#42405e", color: "#d4c5ff" }),
  }]),
);