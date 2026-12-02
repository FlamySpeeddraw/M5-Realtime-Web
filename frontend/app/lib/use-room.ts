"use client";

import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import type { Message } from "./chat-data";

export type Ack<T> = { ok: true; data: T } | { ok: false; code: string; message: string };
type Joined = { mode: "snapshot" | "resume"; epoch: string; messages: Message[]; present: string[] };
type RoomState = {
  id: string; messages: Message[]; present: string[]; ready: boolean;
  error?: string; latest?: Message; recovery?: string; epoch?: string; after: number;
};

function merge(previous: Message[], incoming: Message[]) {
  const messages = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) messages.set(message.id, message);
  return [...messages.values()].sort((a, b) => a.num - b.num).slice(-1000);
}

export function useRoom(socket: Socket, room: string) {
  const cache = useRef(new Map<string, RoomState>());
  const [state, setState] = useState<RoomState>();
  const current = state?.id === room ? state : undefined;

  useEffect(() => {
    let active = true;
    let attempt = 0;
    let waiting = false;
    let buffered: Message[] = [];
    let snapshot = cache.current.get(room) ?? { id: room, messages: [], present: [], ready: false, after: 0 };
    function update(values: Partial<RoomState>) {
      snapshot = { ...snapshot, ...values };
      cache.current.set(room, snapshot);
      setState(snapshot);
    }
    function join() {
      const joining = ++attempt;
      const cursor = snapshot.epoch ? { epoch: snapshot.epoch, after: snapshot.after } : undefined;
      waiting = true;
      buffered = [];
      update({ ready: false, error: undefined, recovery: undefined, latest: undefined });
      socket.timeout(3000).emit("room:join", { room, ...(cursor && { cursor }) }, (error: Error | null, ack: Ack<Joined>) => {
        if (!active || joining !== attempt) return;
        waiting = false;
        if (error || !ack.ok) {
          update({ error: error || ack.ok ? "Le salon ne répond pas." : ack.message });
          return;
        }
        const { epoch, mode, messages, present } = ack.data;
        const combined = merge(mode === "resume" ? snapshot.messages : [], [...messages, ...buffered]);
        update({
          messages: combined, epoch, after: combined.at(-1)?.num ?? 0, present, ready: true,
          recovery: mode === "resume" && messages.length ? `${messages.length} message(s) récupéré(s).`
            : mode === "snapshot" && cursor ? "Historique du salon rechargé." : undefined,
        });
        buffered = [];
      });
    }
    function onMessage(message: Message) {
      if (message.salon !== room) return;
      if (waiting) {
        buffered.push(message);
      } else if (snapshot.ready && !snapshot.messages.some(({ id }) => id === message.id)) {
        update({ messages: merge(snapshot.messages, [message]), after: Math.max(snapshot.after, message.num), latest: message });
      }
    }
    function onPresence(event: { room: string; present: string[] }) {
      if (event.room === room && snapshot.ready) update({ present: event.present });
    }
    function onDisconnect() {
      attempt++;
      waiting = false;
      update({ ready: false, latest: undefined, recovery: undefined });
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

  async function send(text: string, clientId: string) {
    if (!socket.connected) return "Connexion interrompue. Réessayez après la reconnexion.";
    if (!current?.ready) return "Le salon est indisponible.";
    try {
      const ack: Ack<{ message: Message }> = await socket.timeout(3000).emitWithAck("message:send", { room, text, clientId });
      if (!ack.ok) return ack.message;
    } catch {
      return "Aucune confirmation du serveur. Votre texte est conservé.";
    }
  }

  return {
    latest: current?.latest, present: current?.ready ? current.present : [],
    messages: current?.messages ?? [], ready: current?.ready ?? false, recovery: current?.recovery, error: current?.error, send,
  };
}
