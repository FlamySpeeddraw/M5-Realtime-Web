"use client";

import { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";

export function useSocket(token: string, logout: (notice?: string) => void) {
  const socket = useMemo(() => io(process.env.NEXT_PUBLIC_SOCKET_URL, {
    auth: (callback) => callback({ token }),
    autoConnect: false,
    transports: ["websocket"],
    reconnectionAttempts: 8,
  }), [token]);
  const [connection, setConnection] = useState({ connected: false, status: "Connexion…" });

  useEffect(() => {
    function onConnect() {
      setConnection({ connected: true, status: "Connecté" });
    }
    function onDisconnect() {
      setConnection({ connected: false, status: "Connexion interrompue" });
    }
    function onExpired() {
      logout("Votre session a expiré. Reconnectez-vous.");
    }
    function onError(error: Error & { data?: { code: string } }) {
      if (error.data?.code === "AUTH_EXPIRED") return onExpired();
      if (error.data?.code === "AUTH_INVALID") return logout("Session invalide. Reconnectez-vous.");
      if (error.data?.code === "CONNECTION_LIMIT") {
        setConnection({ connected: false, status: error.message });
        return;
      }
      setConnection({ connected: false, status: "Connexion impossible. Vérifiez le réseau et l’origine autorisée." });
    }
    function onReconnectFailed() {
      setConnection({ connected: false, status: "Connexion impossible. Réessayez manuellement." });
    }
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onError);
    socket.on("session:expired", onExpired);
    socket.io.on("reconnect_failed", onReconnectFailed);
    socket.connect();
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onError);
      socket.off("session:expired", onExpired);
      socket.io.off("reconnect_failed", onReconnectFailed);
      socket.disconnect();
    };
  }, [socket, logout]);

  return { socket, ...connection, retry: () => socket.connect() };
}
