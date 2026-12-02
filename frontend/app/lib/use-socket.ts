"use client";

import { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";

export function useSocket(userId: string) {
  const socket = useMemo(() => io(process.env.NEXT_PUBLIC_SOCKET_URL, {
    auth: { userId },
    autoConnect: false,
    transports: ["websocket"],
  }), [userId]);
  const [connection, setConnection] = useState({ connected: false, status: "Connexion…" });

  useEffect(() => {
    function onConnect() {
      setConnection({ connected: true, status: "Connecté" });
    }
    function onDisconnect() {
      setConnection({ connected: false, status: "Connexion interrompue" });
    }
    function onError(error: Error) {
      setConnection({ connected: false, status: socket.active ? "Serveur indisponible, nouvelle tentative…" : error.message });
    }
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onError);
    socket.connect();
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onError);
      socket.disconnect();
    };
  }, [socket]);

  return { socket, ...connection };
}
