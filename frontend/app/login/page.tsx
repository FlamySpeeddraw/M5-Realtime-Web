"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/auth-context";

export default function LoginPage() {
  const { user, notice, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (user) router.replace("/");
  }, [user, router]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    setError(await login(username, password) ?? "");
    setPending(false);
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <span className="brand-icon" aria-hidden="true">◈</span>
        <p className="login-eyebrow">LE COLLECTIF</p>
        <h1 id="login-title">Content de vous retrouver</h1>
        <p className="login-description">Connectez-vous pour rejoindre les conversations.</p>
        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="username">Nom d’utilisateur</label>
          <input id="username" name="username" autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Votre nom d’utilisateur" />
          <label htmlFor="password">Mot de passe</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Votre mot de passe" aria-describedby={error ? "login-error" : undefined} aria-invalid={!!error} />
          {error && <p className="login-error" id="login-error" role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          <button className="send-button" type="submit" disabled={pending}>Se connecter <span aria-hidden="true">↗</span></button>
        </form>
      </section>
    </main>
  );
}
