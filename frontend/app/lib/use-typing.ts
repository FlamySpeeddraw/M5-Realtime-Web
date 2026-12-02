"use client";

import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";

export function useTyping(socket: Socket, room: string, userId: string, present: string[], ready: boolean) {
  const [signals, setSignals] = useState<{ room: string; users: string[] }>();
  const lastSignal = useRef(0);

  useEffect(() => {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    function onTyping(event: { room: string; userId: string }) {
      if (event.room !== room || event.userId === userId) return;
      clearTimeout(timers.get(event.userId));
      setSignals((current) => ({
        room,
        users: [...new Set([...(current?.room === room ? current.users : []), event.userId])],
      }));
      timers.set(event.userId, setTimeout(() => {
        timers.delete(event.userId);
        setSignals((current) => current?.room === room
          ? { room, users: current.users.filter((id) => id !== event.userId) } : current);
      }, 3000));
    }
    function clear() {
      timers.forEach(clearTimeout);
      timers.clear();
      setSignals(undefined);
    }
    socket.on("typing:update", onTyping);
    socket.on("disconnect", clear);
    return () => {
      clear();
      socket.off("typing:update", onTyping);
      socket.off("disconnect", clear);
    };
  }, [socket, room, userId]);

  function notify() {
    if (!ready || !socket.connected) return;
    const time = Date.now();
    if (time - lastSignal.current < 2000) return;
    lastSignal.current = time;
    socket.volatile.emit("typing:start", { room });
  }

  return { notify, typists: signals?.room === room && ready ? signals.users.filter((id) => present.includes(id)) : [] };
}
