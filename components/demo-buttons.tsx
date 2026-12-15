"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_LOGIN } from "@/lib/demo-accounts";

/** Tlačítka „Vyzkoušet jako …“ – jedním klikem přihlásí do demo účtu dané role (založí se sám). */
export function DemoButtons() {
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");

  async function tryAs(login: string, home: string) {
    setPending(login);
    setError("");
    try {
      // Server (app/api/auth/[...path]) jméno a heslo „demo“ přeloží na demo účet.
      const { error } = await authClient.signIn.email({ email: login, password: DEMO_PASSWORD_LOGIN });
      if (error) throw error;
      window.location.replace(home);
    } catch {
      setError("Demo se nepodařilo spustit, zkuste to prosím znovu.");
      setPending("");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-slate-500">Vyzkoušení bez registrace (heslo vždy {DEMO_PASSWORD_LOGIN}):</p>
      {DEMO_ACCOUNTS.map((a) => (
        <button
          key={a.login}
          type="button"
          disabled={pending !== ""}
          onClick={() => tryAs(a.login, a.home)}
          className="btn flex flex-col items-start text-left"
        >
          <span className="font-semibold">
            {pending === a.login ? "Přihlašuji…" : `Vyzkoušet jako ${a.title}`} – {a.login}
          </span>
          <span className="text-xs text-slate-500">{a.description}</span>
        </button>
      ))}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
