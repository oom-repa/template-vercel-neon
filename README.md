# NÁZEV APPKY

Jednou větou: co appka dělá. Zadání: odkaz na Trello kartu.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Hosting Vercel (`fra1`).

## Struktura

- `app/` – stránky, server actions (`app/actions.ts`), `app/api/health` (DB, poslední migrace, přítomnost proměnných)
- `lib/db.ts` – Drizzle nad `pg` (připojení až při prvním dotazu); `lib/schema.ts` zrcadlí migrace
- `lib/auth.ts` – Neon Auth: `currentUser()`, `requireUser()`, `isAdmin()`/`requireAdmin()` (admini = e-maily v env `ADMIN_EMAILS`); cookie secret se odvozuje z `DATABASE_URL`
- `proxy.ts` – přihlášení vyžadováno všude kromě `publicRoutes`
- `app/api/auth/[...path]` + `lib/allowed-emails.ts` – registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`); prázdné = nikdo se nezaregistruje, přihlášení existujících účtů funguje dál. Skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts` (kontrola v `app/api/auth` jde obejít přímým voláním Neon Auth, dává jen hezčí hlášku); URL webhooku `https://<adresa appky>/api/neon-auth-webhook` se nastavuje v Neon Auth (*Settings → Better Auth → Webhooks*, událost `user.before_create`).
- `lib/ai-limit.ts` + `migrations/002_ai_usage.sql` – volitelný vzor pro appky volající AI: `reserveAiCall(userId)` před každým voláním (denní strop `AI_DAILY_LIMIT_PER_USER`, výchozí 30, a `AI_DAILY_LIMIT_TOTAL`, výchozí 300; den podle Europe/Prague), `releaseAiCall(userId)` po neúspěšném volání; smazání účtu má mazat i jeho řádky `ai_usage`. Appka bez AI soubor, tabulku a schéma smaže
- Zpětná vazba (společná část, do appek se kopíruje beze změn): `components/feedback.tsx` (tlačítko „Zpětná vazba“ na každé stránce i pro nepřihlášené – Chyba / Nápad / Dojem, diktování, nepovinné „Kdo jste“; a `<FeedbackQuestion question="…" />` – jedna otázka s palcem a nepovinnou větou, nejvýš jednou za návštěvu, appka si ji vloží na jedno místo ve správnou chvíli), `lib/feedback.ts` (server action: uloží do tabulky `feedback` z `migrations/003_feedback.sql` a s `FEEDBACK_GITHUB_TOKEN` založí issue v `FEEDBACK_GITHUB_REPO`, výchozí `oom-repa/zpetna-vazba`, se štítkem = název repa appky z `VERCEL_GIT_REPO_SLUG`), `lib/feedback-format.ts` (čisté funkce). Samo se přiloží: stránka, verze (commit), účet a role, prohlížeč, okno, poslední chyba z konzole a osobní odkaz `?od=jmeno` (cookie z `proxy.ts`). Obsah, který uživatel do appky vložil, se nepřikládá; token je jen na serveru
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (tabulka `_migrations`, na Vercelu jen při produkčním buildu); `seed.sql` + `npm run db:seed` – fiktivní data
- `tests/*.test.ts` – `node --test`, jen hlavní tok

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint && npm run build
```

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive* (`FEEDBACK_GITHUB_TOKEN` stejný pro všechny appky; *Automatically expose System Environment Variables* nechat zapnuté kvůli `VERCEL_GIT_REPO_SLUG` a `VERCEL_GIT_COMMIT_SHA`) (`ADMIN_EMAILS` a `ALLOWED_EMAILS` jako *plain*, bez `ALLOWED_EMAILS` se nikdo nezaregistruje). V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup krok za krokem: `PLAYBOOK.md` v `oom-repa/factory`.
