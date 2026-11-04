import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "./contexts/auth-context";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
