"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

// Obnova hesla přes Neon Auth: odkaz e-mailem (platí 1 hodinu). Bez vlastního SMTP posílá Neon
// ze sdílené adresy auth@mail.myneon.app (omezený počet e-mailů); když se odeslání nepovede,
// uživatel dostane radu napsat přes „Zpětnou vazbu“. Odkaz vede na /auth/reset-password,
// adresa appky (i preview *.vercel.app) musí být v Neon Auth → trusted domains.

const HELP = "Když e-mail do pár minut nedorazí (zkontrolujte i spam), napište nám přes tlačítko Zpětná vazba vpravo dole.";

export function ForgotPasswordForm() {
  const [state, setState] = useState<"idle" | "pending" | "sent" | "error">("idle");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setState("pending");
    try {
      const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) throw error;
      setState("sent");
    } catch (e) {
      console.error("obnova hesla:", e);
      setState("error");
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">Zapomenuté heslo</h1>
      {state === "sent" ? (
        <>
          <p>Pokud u nás účet s tímto e-mailem je, poslali jsme na něj odkaz pro nastavení nového hesla. Odkaz platí hodinu.</p>
          <p className="text-sm text-slate-500">{HELP}</p>
        </>
      ) : (
        <>
          <p className="text-sm text-slate-500">Pošleme vám e-mailem odkaz, přes který si nastavíte nové heslo.</p>
          <input name="email" type="email" placeholder="E-mail" autoComplete="email" required className="input" />
          {state === "error" && (
            <p className="text-red-700">
              Odkaz se teď nepodařilo odeslat. Zkuste to prosím za chvíli, nebo nám napište přes tlačítko Zpětná vazba.
            </p>
          )}
          <button disabled={state === "pending"} className="btn-primary">
            Poslat odkaz
          </button>
        </>
      )}
      <Link href="/auth/sign-in" className="text-sm text-slate-500">
        Zpět na přihlášení
      </Link>
    </form>
  );
}

export function ResetPasswordForm({ token, invalid }: { token: string; invalid: boolean }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== String(form.get("password2"))) {
      setError("Hesla se neshodují");
      return;
    }
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.resetPassword({ newPassword, token });
      if (error) throw error;
      setDone(true);
    } catch (e) {
      const code = (e as { code?: string } | null)?.code ?? "";
      setError(code === "INVALID_TOKEN" ? "Odkaz už neplatí, nechte si poslat nový." : "Heslo se nepodařilo změnit.");
      setPending(false);
    }
  }

  if (invalid || !token) {
    return (
      <div className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
        <h1 className="text-2xl font-bold">Nové heslo</h1>
        <p>Odkaz je neplatný nebo vypršel (platí hodinu).</p>
        <Link href="/auth/forgot-password" className="btn-primary text-center">
          Poslat nový odkaz
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
        <h1 className="text-2xl font-bold">Heslo je změněné</h1>
        <Link href="/auth/sign-in" className="btn-primary text-center">
          Přihlásit
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">Nové heslo</h1>
      <input name="password" type="password" placeholder="Nové heslo (aspoň 8 znaků)" minLength={8} autoComplete="new-password" required className="input" />
      <input name="password2" type="password" placeholder="Nové heslo znovu" minLength={8} autoComplete="new-password" required className="input" />
      {error && <p className="text-red-700">{error}</p>}
      <button disabled={pending} className="btn-primary">
        Nastavit heslo
      </button>
    </form>
  );
}
