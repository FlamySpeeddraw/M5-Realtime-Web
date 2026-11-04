import type { UserStyle } from "../lib/user-styles";

export default function Avatar({ userStyle }: { userStyle?: UserStyle }) {
  const name = userStyle?.user.username ?? "Utilisateur inconnu";
  const backgroundColor = userStyle?.backgroundColor ?? "#42405e";
  const color = userStyle?.color ?? "#d4c5ff";

  return (
    <span className="avatar" style={{ backgroundColor, color }} aria-hidden="true">
      {name.slice(0, 1)}
    </span>
  );
}