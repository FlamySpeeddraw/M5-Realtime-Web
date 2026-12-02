"use client";

import { useState } from "react";
import { initialNotes, type Room } from "../lib/chat-data";
import type { User } from "../lib/users";

type NoteProps = { user: User; room: Room };

export default function Note({ user, room }: NoteProps) {
  const [notes, setNotes] = useState(initialNotes);
  const note = notes[room.id];

  function updateNote(text: string) {
    const date = new Date().getTime();
    setNotes((current) => {
      const previous = current[room.id];
      if (previous.text === text) return current;
      return {
        ...current,
        [room.id]: {
          salon: room.id,
          version: previous.version,
          text,
          auteur: user,
          date,
        },
      };
    });
  }

  return (
    <section className="notes-panel" aria-labelledby="notes-title">
      <div className="notes-header">
        <div>
          <span className="note-icon" aria-hidden="true">▤</span>
          <h2 id="notes-title">Note locale</h2>
          <span className="private-badge"># {room.name}</span>
        </div>
        {note.auteur && <span className="notes-hint" title={`Dernière modification : ${new Date(note.date).toLocaleString("fr-FR")}`}>
          Version {note.version} · Modifiée par {note.auteur.username}
        </span>}
      </div>
      <label className="sr-only" htmlFor="notes">Note du salon {room.name}</label>
      <textarea id="notes" placeholder={`Les notes du salon # ${room.name}…`} value={note.text} onChange={(event) => updateNote(event.target.value)} />
      <div className="notes-footer">Cette note est conservée pendant cette session, sur cet onglet.</div>
    </section>
  );
}
