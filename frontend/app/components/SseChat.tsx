"use client";

import { useEffect, useState, type SubmitEvent } from "react";

type Message = { id: number; author: string; text: string; at: string };

export default function SseChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [connected, setConnected] = useState(false);
  const [author, setAuthor] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const source = new EventSource("/api/stream");
    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);
    source.addEventListener("message", (event) => {
      const message = JSON.parse(event.data) as Message;
      setMessages((current) => [...current, message]);
    });
    return () => source.close();
  }, []);

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, text: draft }),
      });
      if (!response.ok) throw new Error();
      setDraft((current) => current === draft ? "" : current);
    } catch {
      setError("Le message n’a pas été envoyé.");
    }
  }

  return (
    <main className="main-content">
      <h1>Discussion en direct</h1>
      <p role="status">{connected ? "Connecté" : "Déconnecté"}</p>
      <ul>{messages.map((message, index) => <li key={index}><strong>{message.author}</strong> {message.text}</li>)}</ul>
      <form className="composer" onSubmit={send}>
        <label>Auteur <input required value={author} onChange={(event) => setAuthor(event.target.value)} /></label>
        <label>Message <input required value={draft} onChange={(event) => setDraft(event.target.value)} /></label>
        <button className="send-button" disabled={!connected}>Envoyer</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
