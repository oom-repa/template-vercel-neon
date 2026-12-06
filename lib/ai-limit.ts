import { sql } from "drizzle-orm";
import { db } from "./db";

// Denní strop volání AI: na uživatele (AI_DAILY_LIMIT_PER_USER, výchozí 30)
// a celkem za všechny uživatele (AI_DAILY_LIMIT_TOTAL, výchozí 300). Den podle Europe/Prague.

export const AI_LIMIT_MESSAGE = "Dnešní limit AI je vyčerpaný, zkus to zítra";

const today = sql`(now() AT TIME ZONE 'Europe/Prague')::date`;

function limit(name: string, fallback: number) {
  return Number(process.env[name]) || fallback;
}

/** Zarezervuje jedno volání AI; při překročení limitu vyhodí chybu s AI_LIMIT_MESSAGE. Volat před každým voláním AI. */
export async function reserveAiCall(userId: string) {
  await db().transaction(async (tx) => {
    // Zámek do konce transakce: souběžné rezervace se seřadí, takže kontrola a přičtení jsou atomické.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(424242)`);
    const { rows } = await tx.execute<{ total: number; mine: number }>(sql`
      SELECT coalesce(sum(count), 0)::int AS total,
             coalesce(sum(count) FILTER (WHERE user_id = ${userId}), 0)::int AS mine
      FROM ai_usage WHERE day = ${today}`);
    const { total, mine } = rows[0];
    if (mine >= limit("AI_DAILY_LIMIT_PER_USER", 30) || total >= limit("AI_DAILY_LIMIT_TOTAL", 300)) {
      throw new Error(AI_LIMIT_MESSAGE);
    }
    await tx.execute(sql`
      INSERT INTO ai_usage (user_id, day, count) VALUES (${userId}, ${today}, 1)
      ON CONFLICT (user_id, day) DO UPDATE SET count = ai_usage.count + 1`);
  });
}

/** Vrátí rezervaci, když volání AI selhalo. */
export async function releaseAiCall(userId: string) {
  await db().execute(sql`
    UPDATE ai_usage SET count = count - 1 WHERE user_id = ${userId} AND day = ${today} AND count > 0`);
}
