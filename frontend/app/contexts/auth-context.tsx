"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { User } from "../lib/users";
import type { Room } from "../lib/chat-data";

type Session = { user: User; rooms: Room[]; token: string; expiresAt: number };
type AuthContextValue = {
  user: User | null;
  token: string | null;
  rooms: Room[];
  notice: string;
  login: (username: string, password: string) => Promise<string | undefined>;
  logout: (notice?: string) => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState("");

  const logout = useCallback((message = "") => {
    setSession(null);
    setNotice(message);
    router.replace("/login");
  }, [router]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => logout("Votre session a expiré. Reconnectez-vous."), session.expiresAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [session, logout]);

  async function login(username: string, password: string) {
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) return result.message as string;
      setSession(result);
      setNotice("");
      router.replace("/");
    } catch {
      return "Le serveur de connexion est indisponible.";
    }
  }

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, rooms: session?.rooms ?? [], token: session?.token ?? null, notice, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}
