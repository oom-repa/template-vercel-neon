// Zpětná vazba: čisté funkce bez DB a sítě (testují se v tests/feedback.test.ts).
// Společná část šablony – do appek se kopíruje beze změn.

export const FEEDBACK_KINDS = {
  chyba: "Chyba",
  napad: "Nápad",
  dojem: "Dojem",
  otazka: "Odpověď na otázku",
} as const;

export type FeedbackKind = keyof typeof FEEDBACK_KINDS;
export type FeedbackRating = "nahoru" | "dolu";

/** Typy, které si uživatel vybírá v panelu (otázka se ptá sama). */
export const PANEL_KINDS: FeedbackKind[] = ["chyba", "napad", "dojem"];

/** Cookie s osobním odkazem `?od=jmeno` (ukládá proxy.ts). */
export const OD_COOKIE = "feedback_od";

/** Co posílá prohlížeč (components/feedback.tsx). Obsah formulářů appky sem nepatří. */
export type FeedbackInput = {
  kind: FeedbackKind;
  question?: string | null;
  rating?: FeedbackRating | null;
  message?: string | null;
  who?: string | null;
  pageUrl?: string | null;
  viewport?: string | null;
  lastError?: string | null;
};

/** Kompletní záznam = vstup + kontext doplněný serverem. */
export type FeedbackRecord = FeedbackInput & {
  od?: string | null;
  appVersion?: string | null;
  account?: string | null;
  role?: string | null;
  userAgent?: string | null;
};

/** Osobní odkaz `?od=jmeno`; null, když chybí. */
export function odFromParams(params: URLSearchParams): string | null {
  const value = params.get("od")?.trim().slice(0, 64);
  return value || null;
}

/** Ořízne a vyčistí volný text; prázdný → null. */
export function clean(value: unknown, max = 2000): string | null {
  const text = typeof value === "string" ? value.trim().slice(0, max) : "";
  return text || null;
}

function thumb(rating?: FeedbackRating | null) {
  return rating === "nahoru" ? "👍" : rating === "dolu" ? "👎" : "";
}

export function issueTitle(app: string, f: FeedbackRecord) {
  const head = f.kind === "otazka" ? `${f.question ?? "Otázka"} ${thumb(f.rating)}`.trim() : FEEDBACK_KINDS[f.kind];
  const snippet = (f.message ?? "").replace(/\s+/g, " ").slice(0, 60);
  return `[${app}] ${head}${snippet ? `: ${snippet}` : ""}`;
}

export function issueBody(f: FeedbackRecord) {
  const rows: [string, string | null | undefined][] = [
    ["Typ", FEEDBACK_KINDS[f.kind]],
    ["Otázka", f.question],
    ["Palec", f.rating ? `${thumb(f.rating)} ${f.rating === "nahoru" ? "nahoru" : "dolů"}` : null],
    ["Kdo", f.who],
    ["Odkaz ?od=", f.od],
    ["Stránka", f.pageUrl],
    ["Verze", f.appVersion],
    ["Účet", f.account],
    ["Role", f.role],
    ["Prohlížeč", f.userAgent],
    ["Okno", f.viewport],
    ["Poslední chyba", f.lastError],
  ];
  const table = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `| ${k} | ${String(v).replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)
    .join("\n");
  return `${f.message ?? "_(bez textu)_"}\n\n| | |\n|---|---|\n${table}\n`;
}
