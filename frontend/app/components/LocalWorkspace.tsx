"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "./Header";
import Menu from "./Menu";
import Note from "./Note";
import Salon from "./Salon";
import { useAuth } from "../contexts/auth-context";
import { useTyping } from "../lib/use-typing";
import { useRoom } from "../lib/use-room";
import { useSocket } from "../lib/use-socket";
import type { Room } from "../lib/chat-data";
import { users, type User } from "../lib/users";

export default function Home() {
  const { user, token, rooms, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  if (!user || !token) {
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
  if (!rooms.length) return <p role="status">Aucun salon disponible.</p>;
  return <ChatWorkspace key={user.id} user={user} token={token} availableRooms={rooms} logout={logout} />;
}

function ChatWorkspace({ user, token, availableRooms, logout }: { user: User; token: string; availableRooms: Room[]; logout: (notice?: string) => void }) {
  const { socket, connected, status, retry } = useSocket(token, logout);
  const [activeRoom, setActiveRoom] = useState("general");
  const room = availableRooms.find((item) => item.id === activeRoom) ?? availableRooms[0];
  const discussion = useRoom(socket, room.id);
  const members = users.filter((member) => discussion.present.includes(member.id));
  const typing = useTyping(socket, room.id, user.id, discussion.present, discussion.ready);

  return (
    <div className="app-shell">
      <Header user={user} logout={() => logout()} status={status} retry={connected ? undefined : retry} />
      <div className="workspace">
        <Menu user={user} room={room} availableRooms={availableRooms} members={members} onSelectRoom={setActiveRoom} />
        <main className="main-content">
          <Salon user={user} room={room} memberCount={members.length} discussion={discussion} typing={typing} />
          <Note room={room} discussion={discussion} />
        </main>
      </div>
    </div>
  );
}
