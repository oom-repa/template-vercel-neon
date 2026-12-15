"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DemoButtons } from "@/components/demo-buttons";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name: String(form.get("name")) })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace("/");
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">{mode === "sign-up" ? "Registrace" : "Přihlášení"}</h1>
      {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
      {/* Při přihlášení type="text", aby prošla i demo jména jako „uzivatel.adam“ (na demo účet je přeloží server). */}
      <input
        name="email"
        type={mode === "sign-up" ? "email" : "text"}
        inputMode="email"
        autoCapitalize="none"
        autoComplete="username"
        placeholder={mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}
        required
        className="input"
      />
      <input
        name="password"
        type="password"
        placeholder={mode === "sign-up" ? "Heslo (aspoň 8 znaků)" : "Heslo"}
        minLength={mode === "sign-up" ? 8 : undefined}
        autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
        required
        className="input"
      />
      {error && <p className="text-red-600">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
      </button>
      {mode === "sign-up" ? (
        <Link href="/auth/sign-in" className="text-sm text-slate-500">
          Už mám účet
        </Link>
      ) : (
        <>
          <Link href="/auth/forgot-password" className="text-sm text-slate-500">
            Zapomenuté heslo
          </Link>
          <Link href="/auth/sign-up" className="text-sm text-slate-500">
            Nemám účet – registrace
          </Link>
          <div className="mt-4 border-t border-slate-200 pt-4">
            <DemoButtons />
          </div>
        </>
      )}
    </form>
  );
}
