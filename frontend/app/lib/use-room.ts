"use client";

import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import type { Message } from "./chat-data";

type Ack<T> = { ok: true; data: T } | { ok: false; message: string };
type RoomState = { id: string; messages: Message[]; present: string[]; ready: boolean; error?: string; latest?: Message };

function append(messages: Message[], message: Message) {
  return messages.some((item) => item.id === message.id) ? messages : [...messages, message];
}

export function useRoom(socket: Socket, room: string) {
  const [state, setState] = useState<RoomState>();
  const current = state?.id === room ? state : undefined;

  useEffect(() => {
    let active = true;
    function join() {
      setState({ id: room, messages: [], present: [], ready: false });
      socket.timeout(3000).emit("room:join", { room }, (error: Error | null, ack: Ack<{ messages: Message[]; present: string[] }>) => {
        if (!active) return;
        if (error || !ack.ok) {
          setState({ id: room, messages: [], present: [], ready: false, error: error || ack.ok ? "Le salon ne répond pas." : ack.message });
          return;
        }
        setState({ id: room, messages: ack.data.messages, present: ack.data.present, ready: true });
      });
    }
    function onMessage(message: Message) {
      if (message.salon !== room) return;
      setState((previous) => previous?.id === room && previous.ready
        ? { ...previous, messages: append(previous.messages, message), latest: message } : previous);
    }
    function onPresence(event: { room: string; present: string[] }) {
      if (event.room !== room) return;
      setState((previous) => previous?.id === room && previous.ready
        ? { ...previous, present: event.present } : previous);
    }
    function onDisconnect() {
      setState((previous) => previous?.id === room ? { ...previous, ready: false } : previous);
    }
    socket.on("connect", join);
    socket.on("disconnect", onDisconnect);
    socket.on("message:new", onMessage);
    socket.on("presence:update", onPresence);
    if (socket.connected) join();
    return () => {
      active = false;
      socket.off("connect", join);
      socket.off("disconnect", onDisconnect);
      socket.off("message:new", onMessage);
      socket.off("presence:update", onPresence);
      if (socket.connected) socket.emit("room:leave", { room });
    };
  }, [socket, room]);

  async function send(text: string) {
    if (!socket.connected) return "Connexion interrompue. Réessayez après la reconnexion.";
    if (!current?.ready) return "Le salon est indisponible.";
    let ack: Ack<{ message: Message }>;
    try {
      ack = await socket.timeout(3000).emitWithAck("message:send", { room, text });
    } catch {
      return "Aucune confirmation du serveur. Votre texte est conservé.";
    }
    if (!ack.ok) return ack.message;
    const { message } = ack.data;
    setState((previous) => previous?.id === room && previous.ready
      ? { ...previous, messages: append(previous.messages, message) } : previous);
  }

  return { latest: current?.latest, present: current?.ready ? current.present : [], messages: current?.messages ?? [], ready: current?.ready ?? false, error: current?.error, send };
}
