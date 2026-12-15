import { eq } from "drizzle-orm";
import type { DemoAccount } from "./demo-accounts";
import { db } from "./db";
import { notes } from "./schema";

/**
 * Ukázková data demo účtu – appka si je přepíše podle své domény. Volá se při přihlášení
 * demo účtem (lib/demo-ensure.ts) a doplní data jen tehdy, když účet žádná nemá: zápisy
 * jsou povolené a co si návštěvník přidá, zůstane. Sdílená data pro všechny patří do seed.sql.
 */
export async function fillDemoData(userId: string, demo: DemoAccount) {
  const existing = await db().select({ id: notes.id }).from(notes).where(eq(notes.userId, userId)).limit(1);
  if (existing.length > 0) return;
  const texts = demo.admin
    ? ["Zkontrolovat nové registrace", "Projít zpětnou vazbu"]
    : ["Koupit mléko", "Zavolat do servisu kvůli kolu", "Vyzkoušet tuhle appku"];
  await db().insert(notes).values(texts.map((text) => ({ userId, text })));
}
