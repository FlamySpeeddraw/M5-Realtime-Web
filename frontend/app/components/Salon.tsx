"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { initialMessages, type Message, type Room } from "../lib/chat-data";
import { users, type User } from "../lib/users";
import Avatar from "./Avatar";
import { userStyles } from "../lib/user-styles";

type SalonProps = { user: User; room: Room; memberCount: number };

export default function Salon({ user, room, memberCount }: SalonProps) {
  const nextMessageNum = useRef(Math.max(...Object.values(initialMessages).flat().map((message) => message.num)) + 1);
  const [messages, setMessages] = useState(initialMessages);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draft = drafts[room.id] ?? "";

  function sendMessage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || (room.staffOnly && user.role !== "staff")) return;
    const message: Message = {
      id: crypto.randomUUID(),
      num: nextMessageNum.current++,
      salon: room.id,
      auteur: user.id,
      text: draft.trim(),
      date: new Date().getTime(),
    };
    setMessages((current) => ({ ...current, [room.id]: [...current[room.id], message] }));
    setDrafts((current) => ({ ...current, [room.id]: "" }));
  }

  return (
    <section className="chat-panel" aria-labelledby="room-title">
      <header className="chat-header"><div className="channel-icon" aria-hidden="true">#</div><div><h1 id="room-title">{room.name}</h1><p>{room.description}</p></div><span className="member-count">{memberCount} membres</span></header>
      <div className="messages" role="log" aria-label={`Messages du salon ${room.name}`} aria-live="polite" tabIndex={0}>
        <div className="conversation-start"><span aria-hidden="true">#</span><h2>Bienvenue dans {room.name}</h2><p>C’est ici que la conversation commence.</p></div>
        <div className="date-divider"><span>Aujourd’hui</span></div>
        {messages[room.id].map((message) => {
          const author = users.find((member) => member.id === message.auteur);
          const username = author?.username ?? "Utilisateur inconnu";
          return (
            <article className="message" key={message.id}>
              <Avatar userStyle={userStyles[message.auteur]} />
              <div className="message-body">
                <div className="message-meta">
                  <strong>{username}</strong>
                  {message.auteur === user.id && <span className="you-badge">vous</span>}
                  <time className="message-time" dateTime={new Date(message.date).toISOString()}>
                    {new Date(message.date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  </time>
                </div>
                <p>{message.text}</p>
              </div>
            </article>
          );
        })}
      </div>
      <form className="composer" onSubmit={sendMessage}>
        <label className="sr-only" htmlFor="message">Message dans {room.name}</label>
        <input id="message" type="text" autoComplete="off" placeholder={`Écrire dans # ${room.name}…`} value={draft} onChange={(event) => setDrafts((current) => ({ ...current, [room.id]: event.target.value }))} />
        <button className="send-button" type="submit" disabled={!draft.trim()}>Envoyer <span aria-hidden="true">↗</span></button>
      </form>
    </section>
  );
}
