"use client";

import type { User } from "../lib/users";

type HeaderProps = { user: User; logout: () => void };

export default function Header({ user, logout }: HeaderProps) {
return (
    <header className="topbar">
      <div className="session"><span className="status-dot" />Connecté en tant que <strong>{user.username}</strong><span className="you-badge">{user.role}</span></div>
      <button className="logout" type="button" onClick={logout}>Se déconnecter <span aria-hidden="true">↗</span></button>
    </header>
  );
}
