"use client";

import { useEffect, useState } from "react";
import type { Room } from "../lib/chat-data";
import type { useRoom } from "../lib/use-room";
import { users } from "../lib/users";

type Draft = { text: string; base: string; error?: string };
type NoteProps = { room: Room; discussion: ReturnType<typeof useRoom> };

export default function Note({ room, discussion }: NoteProps) {
  const { note, noteAnnouncement, ready, saveNote } = discussion;
  const [drafts, setDrafts] = useState<Record<string, Draft | undefined>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const id = room.id;
  const draft = drafts[id];
  const pending = saving[id];
  const conflict = Boolean(note && draft && draft.base !== note.version && !pending);
  const author = users.find(({ id }) => id === note?.auteur);

  useEffect(() => {
    if (!ready || !draft || draft.error || pending || draft.base !== note?.version) return;
    const editing = draft;
    const timer = window.setTimeout(async () => {
      setSaving((current) => ({ ...current, [id]: true }));
      const result = await saveNote(editing.text, editing.base);
      setDrafts((current) => {
        const latest = current[id];
        if (!latest || latest.base !== editing.base) return current;
        if (!result.ok) return { ...current, [id]: { ...latest, error: result.message } };
        return {
          ...current,
          [id]: latest.text === editing.text ? undefined : { ...latest, base: result.data.note.version },
        };
      });
      setSaving((current) => ({ ...current, [id]: false }));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [ready, draft, pending, note?.version, saveNote, id]);

  function edit(text: string) {
    if (!note) return;
    setDrafts((current) => ({
      ...current,
      [id]: { text, base: current[id]?.base ?? note.version },
    }));
  }

  return (
    <section className="notes-panel" aria-labelledby="notes-title">
      <div className="notes-header">
        <div>
          <span className="note-icon" aria-hidden="true">▤</span>
          <h2 id="notes-title">Note partagée</h2>
          <span className="private-badge"># {room.name}</span>
        </div>
        {author && <span className="notes-hint">Modifiée par {author.username}</span>}
      </div>
      <div className="sr-only" role="status">
        {noteAnnouncement && <span key={noteAnnouncement}>La note du salon a été mise à jour.</span>}
      </div>
      <label className="sr-only" htmlFor="notes">Note du salon {room.name}</label>
      <textarea id="notes" maxLength={2000} placeholder={`Les notes du salon # ${room.name}…`}
        disabled={!note} value={draft?.text ?? note?.text ?? ""} onChange={(event) => edit(event.target.value)} />
      <div className="notes-footer">
        {conflict && note && draft ? (
          <div>
            <p role="status">Une autre version est disponible. Votre brouillon est conservé.</p>
            <details><summary>Voir la version partagée</summary><p>{note.text || "Note vide"}</p></details>
            <button type="button" onClick={() => setDrafts((current) => ({ ...current, [id]: undefined }))}>Adopter la version partagée</button>
            <button type="button" disabled={!ready} onClick={() => setDrafts((current) => ({
              ...current, [id]: { text: draft.text, base: note.version },
            }))}>Publier mon brouillon</button>
          </div>
        ) : draft?.error ? (
          <div>
            <p role="status">{draft.error}</p>
            <button type="button" disabled={!ready} onClick={() => edit(draft.text)}>Réessayer</button>
          </div>
        ) : !ready ? "Synchronisation en attente…" : pending ? "Enregistrement…" : draft ? "Modifications en attente…" : "Note synchronisée"}
      </div>
    </section>
  );
}
