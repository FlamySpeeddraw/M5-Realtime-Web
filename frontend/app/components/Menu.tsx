"use client";

import type { Room } from "../lib/chat-data";
import type { User } from "../lib/users";
import Avatar from "./Avatar";
import { userStyles } from "../lib/user-styles";

type MenuProps = {
  user: User;
  room: Room;
  availableRooms: Room[];
  members: User[];
  onSelectRoom: (id: string) => void;
};

export default function Menu({ user, room, availableRooms, members, onSelectRoom }: MenuProps) {
  return (
    <aside className="sidebar">
      <div className="workspace-brand"><span className="brand-icon" aria-hidden="true">◈</span><div>Le collectif<span>Notre espace de travail</span></div></div>
      <nav aria-label="Salons de discussion">
        <h2 className="section-label">Salons <span>{availableRooms.length}</span></h2>
        <div className="room-list">
          {availableRooms.map((item) => (
            <button key={item.id} type="button" className={`room-button ${room.id === item.id ? "active" : ""}`} aria-current={room.id === item.id ? "page" : undefined} onClick={() => onSelectRoom(item.id)}>
              <span className="hash" aria-hidden="true">#</span>{item.name}{room.id === item.id && <span className="room-indicator" />}
            </button>
          ))}
        </div>
      </nav>
      <section className="members" aria-labelledby="members-title">
        <h2 className="section-label" id="members-title">Dans ce salon <span>{members.length}</span></h2>
        <ul>{members.map((member) => <li key={member.id}><div className="member-avatar"><Avatar userStyle={userStyles[member.id]} /><span className="member-status" /></div><span>{member.username}{member.id === user.id && <small>vous</small>}{member.role === "staff" && <small>staff</small>}</span></li>)}</ul>
      </section>
      <div className="sidebar-footer"><span className="status-dot" /> Un endroit pour avancer ensemble.</div>
    </aside>
  );
}
