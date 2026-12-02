"use client";

import { useEffect, useRef, useState } from "react";

type Message = { id: number; author: string; text: string; at: string };

export function useWebSocket(author: string | null) {
  const socket = useRef<WebSocket | null>(null);
  const [status, setStatus] = useState("Connexion…");
  const [ready, setReady] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!author) return;
    const url = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:3001/ws";
    const connection = new WebSocket(url);
    socket.current = connection;
    connection.onopen = () => connection.send(JSON.stringify({ v: 1, type: "hello", payload: { author } }));
    connection.onmessage = ({ data }) => {
      const { type, payload } = JSON.parse(data);
      if (type === "welcome") {
        setStatus("Connecté");
        setReady(true);
      }
      if (type === "message") setMessages((current) => [...current, payload]);
      if (type === "error") setError(payload.message);
    };
    connection.onclose = ({ code }) => {
      setReady(false);
      setStatus("Déconnecté (" + code + ")");
    };
    return () => {
      connection.onopen = connection.onmessage = connection.onclose = null;
      connection.close();
      socket.current = null;
    };
  }, [author]);

  function send(text: string) {
    if (!ready || socket.current?.readyState !== WebSocket.OPEN) return false;
    setError("");
    socket.current.send(JSON.stringify({ v: 1, type: "send", payload: { text } }));
    return true;
  }

  return { status, ready, messages, error, send };
}
