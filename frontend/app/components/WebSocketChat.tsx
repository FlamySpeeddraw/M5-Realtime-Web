"use client";

import { useState } from "react";
import { useWebSocket } from "../lib/use-websocket";

export default function WebSocketChat() {
  const [author, setAuthor] = useState("");
  const [session, setSession] = useState<{ author: string; attempt: number }>();
  return (
    <main className="main-content">
      <h1>Discussion en direct</h1>
      <form className="composer" onSubmit={(event) => {
        event.preventDefault();
        if (author.trim()) setSession({ author: author.trim(), attempt: (session?.attempt ?? 0) + 1 });
      }}>
        <label>Auteur <input required maxLength={40} value={author} onChange={(event) => setAuthor(event.target.value)} /></label>
        <button className="send-button">Se connecter</button>
      </form>
      {session && <Discussion key={session.attempt} author={session.author} />}
    </main>
  );
}

function Discussion({ author }: { author: string }) {
  const { status, ready, messages, error, send } = useWebSocket(author);
  const [draft, setDraft] = useState("");
  return (
    <>
      <p role="status">{status}</p>
      <ul>{messages.map((message) => <li key={message.id}><strong>{message.author}</strong> {message.text}</li>)}</ul>
      <form className="composer" onSubmit={(event) => {
        event.preventDefault();
        if (draft.trim() && send(draft.trim())) setDraft("");
      }}>
        <label>Message <input required maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} /></label>
        <button className="send-button" disabled={!ready || !draft.trim()}>Envoyer</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
