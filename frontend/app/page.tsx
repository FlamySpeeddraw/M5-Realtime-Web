"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "./components/Header";
import Menu from "./components/Menu";
import Note from "./components/Note";
import Salon from "./components/Salon";
import { useAuth } from "./contexts/auth-context";
import { rooms } from "./lib/chat-data";
import { users, type User } from "./lib/users";

export default function Home() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  if (!user) {
    return (
      <main className="login-page">
        <section className="login-card" aria-labelledby="session-title">
          <span className="brand-icon" aria-hidden="true">◈</span>
          <p className="login-eyebrow">LE COLLECTIF</p>
          <h1 id="session-title">Votre espace de discussion</h1>
          <p className="login-description" role="status">Chargement de votre session…</p>
        </section>
      </main>
    );
  }
  return <ChatWorkspace key={user.id} user={user} logout={logout} />;
}

function ChatWorkspace({ user, logout }: { user: User; logout: () => void }) {
  const [activeRoom, setActiveRoom] = useState("general");
  const availableRooms = rooms.filter((item) => !item.staffOnly || user.role === "staff");
  const room = availableRooms.find((item) => item.id === activeRoom) ?? availableRooms[0];
  const members = users.filter((member) => !room.staffOnly || member.role === "staff");

  return (
    <div className="app-shell">
      <Header user={user} logout={logout} />
      <div className="workspace">
        <Menu user={user} room={room} availableRooms={availableRooms} members={members} onSelectRoom={setActiveRoom} />
        <main className="main-content">
          <Salon user={user} room={room} memberCount={members.length} />
          <Note user={user} room={room} />
        </main>
      </div>
    </div>
  );
}