"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { accounts, users, type User } from "../lib/users";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const sessionKey = "collectif-user-id";
const sessionEvent = "collectif-auth-change";

function subscribe(callback: () => void) {
  window.addEventListener(sessionEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(sessionEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSessionId() {
  return sessionStorage.getItem(sessionKey);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const userId = useSyncExternalStore(subscribe, getSessionId, () => null);
  const isReady = useSyncExternalStore(subscribe, () => true, () => false);
  const user = users.find((item) => item.id === userId) ?? null;

  function login(username: string, password: string) {
    const account = accounts.find((item) => item.username.toLowerCase() === username.trim().toLowerCase() && item.password === password);
    if (!account) return false;
    sessionStorage.setItem(sessionKey, account.id);
    window.dispatchEvent(new Event(sessionEvent));
    router.replace("/");
    return true;
  }

  function logout() {
    sessionStorage.removeItem(sessionKey);
    window.dispatchEvent(new Event(sessionEvent));
    router.replace("/login");
  }

  return (
    <AuthContext.Provider value={{ user, isLoading: !isReady, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}