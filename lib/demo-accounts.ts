/**
 * Demo účty pro návštěvníky z odkazu: jeden pro každou roli, přihlášení personalizovaným jménem
 * a heslem „demo“ (nebo jedním klikem „Vyzkoušet jako …“). Účty se zakládají samy při prvním
 * přihlášení (lib/demo-provision.ts), žádná registrace. Čistý modul bez závislostí – načítá ho
 * i přihlašovací stránka v prohlížeči.
 *
 * V appce: přejmenujte role a jména podle domény, `home` = kam demo účet po přihlášení dovést,
 * `admin` = pevná role (env ADMIN_EMAILS ji u demo účtů nemění). Jméno: role + křestní jméno,
 * malá písmena bez diakritiky, oddělené tečkou. E-mail je technický, uživatel ho nevidí.
 */

/** Heslo, které se zadává na přihlašovací stránce (skutečné heslo účtů zná jen server). */
export const DEMO_PASSWORD_LOGIN = "demo";

/** Doména technických e-mailů demo účtů (rezervovaná, e-maily nikam nechodí). */
export const DEMO_EMAIL_DOMAIN = "demo.example.com";

export type DemoAccount = {
  login: string;
  /** Skrytá jména, na stránce se neukazují (`demo` kvůli zvyku z ostatních appek). */
  aliases: string[];
  email: string;
  name: string;
  /** Text tlačítka „Vyzkoušet jako {title}“. */
  title: string;
  description: string;
  home: string;
  admin: boolean;
};

const account = (a: Omit<DemoAccount, "email">): DemoAccount => ({ ...a, email: `${a.login}@${DEMO_EMAIL_DOMAIN}` });

export const DEMO_ACCOUNTS: DemoAccount[] = [
  account({
    login: "uzivatel.adam",
    aliases: ["demo"],
    name: "Adam Ukázkový",
    title: "uživatel Adam",
    description: "běžný uživatel s ukázkovými poznámkami",
    home: "/",
    admin: false,
  }),
  account({
    login: "spravkyne.eva",
    aliases: [],
    name: "Eva Ukázková",
    title: "správkyně Eva",
    description: "admin appky",
    home: "/",
    admin: true,
  }),
];

/** Demo účet podle přihlašovacího jména nebo skrytého aliasu (bez ohledu na velikost písmen a mezery). */
export function findDemoAccount(login: string): DemoAccount | undefined {
  const name = login.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.login === name || a.aliases.includes(name));
}

/** Demo účet podle technického e-mailu. */
export function demoAccountByEmail(email: string): DemoAccount | undefined {
  const address = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === address);
}

/** Je e-mail z domény demo účtů? (Na ty se neposílá obnova hesla ani nejde registrace.) */
export function isDemoEmail(email: string) {
  return email.trim().toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`);
}

/**
 * Demo jméno + heslo „demo“ → technický e-mail a skutečné heslo demo účtů (`demoPassword`);
 * cokoli jiného beze změny.
 */
export function resolveDemoLogin(email: string, password: string, demoPassword: string) {
  const demo = findDemoAccount(email);
  if (demo && password === DEMO_PASSWORD_LOGIN) return { email: demo.email, password: demoPassword, demo };
  return { email, password, demo: undefined };
}
