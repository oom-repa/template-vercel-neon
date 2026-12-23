/**
 * Události měření používání (společná část šablony). Stejné názvy ve všech appkách, ať jdou
 * appky porovnat: `registrace` (nový účet), `demo` (přihlášení do demo účtu), `hlavni-akce`
 * (to hlavní, kvůli čemu appka je – appka si vybere jedno místo, v šabloně přidání poznámky).
 * Volitelný `typ` hlavní akci upřesní (např. „rezervace“), když jich appka má víc.
 */
export const APP_EVENTS = ["registrace", "demo", "hlavni-akce"] as const;
export type AppEvent = (typeof APP_EVENTS)[number];

export type WeekRow = { week: string; name: string; count: number; users: number };

/** Tabulka po týdnech: týden → počty událostí a lidí (nejnovější týden první). */
export function byWeek(rows: WeekRow[]) {
  const weeks = new Map<string, Record<string, { count: number; users: number }>>();
  for (const row of rows) {
    const week = weeks.get(row.week) ?? {};
    week[row.name] = { count: row.count, users: row.users };
    weeks.set(row.week, week);
  }
  return [...weeks.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([week, events]) => ({ week, events }));
}
