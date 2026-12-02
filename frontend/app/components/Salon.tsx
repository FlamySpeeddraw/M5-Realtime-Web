"use client";

import { useRef, useState, type SubmitEvent } from "react";
import type { Room } from "../lib/chat-data";
import { users, type User } from "../lib/users";
import type { useTyping } from "../lib/use-typing";
import type { useRoom } from "../lib/use-room";
import Avatar from "./Avatar";
import { userStyles } from "../lib/user-styles";

type SalonProps = { user: User; room: Room; memberCount: number; discussion: ReturnType<typeof useRoom>; typing: ReturnType<typeof useTyping> };

export default function Salon({ user, room, memberCount, discussion, typing }: SalonProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const attempts = useRef(new Map<string, { text: string; id: string }>());
  const latest = discussion.latest;
  const draft = drafts[room.id] ?? "";

  async function sendMessage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || pending[room.id]) return;
    const previous = attempts.current.get(room.id);
    const attempt = previous?.text === draft ? previous : { text: draft, id: crypto.randomUUID() };
    attempts.current.set(room.id, attempt);
    setPending((current) => ({ ...current, [room.id]: true }));
    setSent((current) => ({ ...current, [room.id]: false }));
    setErrors((current) => ({ ...current, [room.id]: undefined }));
    const error = await discussion.send(draft, attempt.id);
    setPending((current) => ({ ...current, [room.id]: false }));
    setErrors((current) => ({ ...current, [room.id]: error }));
    if (!error) {
      attempts.current.delete(room.id);
      setSent((current) => ({ ...current, [room.id]: true }));
      setDrafts((current) => current[room.id] === draft ? { ...current, [room.id]: "" } : current);
    }
  }

  return (
    <section className="chat-panel" aria-labelledby="room-title">
      <header className="chat-header"><div className="channel-icon" aria-hidden="true">#</div><div><h1 id="room-title">{room.name}</h1><p>{room.description}</p></div><span className="member-count">{memberCount} membres</span></header>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {latest && latest.auteur !== user.id && <span key={latest.id}>
          {users.find((member) => member.id === latest.auteur)?.username} : {latest.text}
        </span>}
      </div>
      <div className="sr-only" role="status">{discussion.recovery}</div>
      <div className="messages" role="region" aria-label={`Messages du salon ${room.name}`} tabIndex={0}>
        <div className="conversation-start"><span aria-hidden="true">#</span><h2>Bienvenue dans {room.name}</h2><p>C’est ici que la conversation commence.</p></div>
        <div className="date-divider"><span>Aujourd’hui</span></div>
        {discussion.messages.map((message) => {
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
      {typing.typists.length > 0 && <p className="notes-hint">
        {users.filter((member) => typing.typists.includes(member.id)).map((member) => member.username).join(", ")}
        {typing.typists.length === 1 ? " écrit…" : " écrivent…"}
      </p>}
      <form className="composer" onSubmit={sendMessage}>
        <label className="sr-only" htmlFor="message">Message dans {room.name}</label>
        <input id="message" type="text" autoComplete="off" maxLength={2000} placeholder={`Écrire dans # ${room.name}…`} value={draft} onChange={(event) => {
          const text = event.target.value;
          setDrafts((current) => ({ ...current, [room.id]: text }));
          if (text.trim()) typing.notify();
        }} />
        <button className="send-button" type="submit" disabled={!draft.trim() || pending[room.id] || !discussion.ready}>{pending[room.id] ? "Envoi…" : "Envoyer"} <span aria-hidden="true">↗</span></button>
      </form>
      <div className="sr-only" role="status">{sent[room.id] ? "Message envoyé." : ""}</div>
      {(errors[room.id] || discussion.error) && <p role="alert">{errors[room.id] || discussion.error}</p>}
    </section>
  );
}
