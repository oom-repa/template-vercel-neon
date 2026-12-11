"use client";

import { useEffect, useRef, useState } from "react";
import { submitFeedback } from "@/lib/feedback";
import { FEEDBACK_KINDS, PANEL_KINDS, type FeedbackInput, type FeedbackKind, type FeedbackRating } from "@/lib/feedback-format";

// Společná část šablony – do appek se kopíruje beze změn.
// <FeedbackButton /> je v app/layout.tsx (každá stránka, i pro nepřihlášené).
// <FeedbackQuestion question="…" /> si appka vloží na jedno místo ve správnou chvíli (např. po dokončení hlavní akce).

let lastError: string | null = null;
let listening = false;

/** Pamatuje si poslední chybu z konzole / nezachycenou výjimku (posílá se se zpětnou vazbou). */
function trackErrors() {
  if (listening) return;
  listening = true;
  const remember = (value: unknown) => {
    lastError = String(value instanceof Error ? `${value.name}: ${value.message}` : value).slice(0, 1000);
  };
  window.addEventListener("error", (e) => remember(e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => remember(e.reason));
  const original = console.error;
  console.error = (...args: unknown[]) => {
    remember(args.map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : String(a))).join(" "));
    original(...args);
  };
}

/** Odešle zpětnou vazbu; adresu stránky, okno a poslední chybu přiloží sám. */
function send(data: Omit<FeedbackInput, "pageUrl" | "viewport" | "lastError">) {
  return submitFeedback({
    ...data,
    pageUrl: window.location.href,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    lastError,
  });
}

/** Plovoucí tlačítko „Zpětná vazba“: Chyba / Nápad / Dojem, text s diktováním, nepovinné „Kdo jste“. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>("chyba");
  const [message, setMessage] = useState("");
  const [who, setWho] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(trackErrors, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!message.trim()) return;
    setState("sending");
    try {
      await send({ kind, message, who });
      setState("sent");
      setMessage("");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 print:hidden">
      {open && (
        <form
          onSubmit={submit}
          className="w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <p className="font-semibold">Zpětná vazba</p>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:text-slate-900" aria-label="Zavřít">
              ✕
            </button>
          </div>
          {state === "sent" ? (
            <div className="space-y-3 text-sm">
              <p>Díky, dorazilo to. Každou zprávu čteme.</p>
              <button type="button" className="btn" onClick={() => setState("idle")}>
                Napsat další
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                {PANEL_KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`rounded-full border px-3 py-1 text-sm ${kind === k ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300"}`}
                  >
                    {FEEDBACK_KINDS[k]}
                  </button>
                ))}
              </div>
              <div className="relative">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  required
                  placeholder={kind === "chyba" ? "Co nefunguje?" : kind === "napad" ? "Co vám chybí?" : "Jak to na vás působí?"}
                  className="input pr-10 text-sm"
                />
                <Dictation onText={(t) => setMessage((m) => (m ? `${m} ${t}` : t))} />
              </div>
              <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Kdo jste? (nepovinné)" className="input text-sm" />
              {state === "error" && <p className="text-sm text-red-700">Odeslání se nepovedlo, zkuste to prosím znovu.</p>}
              <button disabled={state === "sending"} className="btn-primary w-full py-2">
                {state === "sending" ? "Odesílám…" : "Odeslat"}
              </button>
              <p className="text-xs text-slate-500">Přiložíme adresu stránky, prohlížeč a technické údaje o chybě.</p>
            </>
          )}
        </form>
      )}
      <button onClick={() => setOpen((o) => !o)} className="btn-primary px-4 py-2 shadow-lg">
        Zpětná vazba
      </button>
    </div>
  );
}

/**
 * Jedna otázka ve správnou chvíli: palec nahoru/dolů + nepovinná věta.
 * Nejvýš jednou za návštěvu (sessionStorage podle znění otázky), jde zavřít.
 */
export function FeedbackQuestion({ question, hint }: { question: string; hint?: string }) {
  const [visible, setVisible] = useState(false);
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    trackErrors();
    const key = `feedback_question:${question}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage je jen v prohlížeči
    setVisible(true);
  }, [question]);

  if (!visible) return null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!rating && !message.trim()) return;
    try {
      await send({ kind: "otazka", question, rating, message });
    } catch {
      // nepovinná otázka nemá obtěžovat chybou
    }
    setSent(true);
  }

  return (
    <div className="relative mx-auto mt-8 max-w-md rounded-lg border border-slate-200 bg-white p-5 text-left">
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="absolute top-3 right-4 text-slate-500 hover:text-slate-900"
        aria-label="Zavřít"
      >
        ✕
      </button>
      {sent ? (
        <p className="text-sm">Díky za odpověď, hodně nám pomůže.</p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <p className="pr-6 font-semibold">{question}</p>
          {hint && <p className="text-sm text-slate-500">{hint}</p>}
          <div className="flex gap-2">
            {(["nahoru", "dolu"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRating(r)}
                aria-label={r === "nahoru" ? "Palec nahoru" : "Palec dolů"}
                className={`rounded-full border px-4 py-1.5 text-lg ${rating === r ? "border-slate-900 bg-slate-100" : "border-slate-300"}`}
              >
                {r === "nahoru" ? "👍" : "👎"}
              </button>
            ))}
          </div>
          <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Jedna věta (nepovinné)" className="input text-sm" />
          <button className="btn">Odeslat</button>
        </form>
      )}
    </div>
  );
}

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
};

/** Diktování přes Web Speech API; kde ho prohlížeč nemá, tlačítko se neukáže. */
function Dictation({ onText }: { onText: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dostupnost API jde zjistit až v prohlížeči
    setSupported(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);

  if (!supported) return null;

  function toggle() {
    if (active) return recognition.current?.stop();
    const w = window as unknown as Record<string, new () => Recognition>;
    const r = new (w.SpeechRecognition ?? w.webkitSpeechRecognition)();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.onresult = (e) => onText(Array.from(e.results, (res) => res[0].transcript).join(" "));
    r.onend = () => setActive(false);
    recognition.current = r;
    r.start();
    setActive(true);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={active ? "Zastavit diktování" : "Diktovat"}
      aria-label={active ? "Zastavit diktování" : "Diktovat"}
      className={`absolute top-2 right-2 rounded-full p-1.5 text-sm ${active ? "bg-red-600 text-white" : "text-slate-500 hover:text-slate-900"}`}
    >
      🎤
    </button>
  );
}
