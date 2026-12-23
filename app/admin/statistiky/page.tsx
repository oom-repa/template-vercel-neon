import { sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { APP_EVENTS, byWeek, type WeekRow } from "@/lib/analytics-events";
import { currentUser, isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const LABELS: Record<string, string> = { registrace: "Registrace", demo: "Spuštění dema", "hlavni-akce": "Hlavní akce" };

// Přehled měření z tabulky app_events (lib/analytics.ts) po týdnech za posledních 8 týdnů.
// Návštěvy stránek jsou ve Vercelu (projekt → Analytics). Hlavní akce bez demo účtů = skuteční uživatelé.
export default async function StatisticsPage() {
  if (!isAdmin(await currentUser())) notFound();

  const { rows } = await db().execute(sql`
    SELECT to_char(date_trunc('week', created_at AT TIME ZONE 'Europe/Prague'), 'YYYY-MM-DD') AS week,
           CASE WHEN name = 'hlavni-akce' AND NOT demo THEN 'hlavni-akce-bez-dema' ELSE name END AS name,
           count(*)::int AS count,
           count(DISTINCT user_id)::int AS users
    FROM app_events
    WHERE created_at > now() - interval '8 weeks'
    GROUP BY 1, 2`);
  const weeks = byWeek(rows as WeekRow[]);
  const columns = [...APP_EVENTS, "hlavni-akce-bez-dema"];

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="mb-1 text-2xl font-bold">Statistiky používání</h1>
      <p className="mb-4 text-sm text-slate-500">
        Po týdnech (od pondělí): počet událostí a v závorce počet různých účtů. Návštěvy stránek ukazuje Vercel → Analytics.
      </p>
      {weeks.length === 0 ? (
        <p>Zatím žádné události.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-300">
              <th className="py-2">Týden</th>
              {columns.map((c) => (
                <th key={c} className="py-2">
                  {LABELS[c] ?? "Hlavní akce bez dema"}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map(({ week, events }) => (
              <tr key={week} className="border-b border-slate-200">
                <td className="py-2">{week}</td>
                {columns.map((c) => (
                  <td key={c} className="py-2">
                    {events[c] ? `${events[c].count} (${events[c].users})` : "–"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
