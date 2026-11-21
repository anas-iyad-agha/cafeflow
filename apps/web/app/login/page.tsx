"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, setSession, type AuthUser } from "../../lib/api";
import { LanguageSwitch, useI18n } from "../../lib/i18n";
import { PasswordInput } from "../../lib/password-input";

export default function LoginPage() {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({ username: "", password: "" });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextFields = {
      username: username.trim() ? "" : "Username is required",
      password: password.trim() ? "" : "Password is required",
    };
    setFieldErrors(nextFields);
    if (nextFields.username || nextFields.password) {
      setError("");
      return;
    }
    setError("");
    try {
      const result = await api<{ token: string; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      setSession(result.token, result.user);
      if (result.user.role === "SUPER_ADMIN") router.push("/staff");
      else if (result.user.cafeId) router.push(`/staff/cafes/${result.user.cafeId}`);
      else router.push("/staff");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    }
  }

  return (
    <main className="shell">
      <div className="topbar">
        <h1 style={{ margin: 0 }}>{t("staffSignIn")}</h1>
        <LanguageSwitch />
      </div>
      <form className="card stack" onSubmit={onSubmit} style={{ maxWidth: 420 }}>
        <label className="field">
          <span>{t("username")}</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} dir="ltr" />
          {fieldErrors.username ? <p className="error">{errorText(fieldErrors.username)}</p> : null}
        </label>
        <label className="field">
          <span>{t("password")}</span>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} />
          {fieldErrors.password ? <p className="error">{errorText(fieldErrors.password)}</p> : null}
        </label>
        {error ? <p className="error">{errorText(error)}</p> : null}
        <button className="btn" type="submit">{t("signIn")}</button>
      </form>
    </main>
  );
}
