import type { DemoAccount } from "./demo-accounts";
import { fillDemoData } from "./demo-data";
import { pool } from "./db";
import { ensureDemoAccount } from "./demo-provision";

// Před přihlášením demo účtem ověříme, že účet existuje, má aktuální heslo a ukázková data.
// V rámci jedné instance serveru stačí jednou na účet.
const ensured = new Set<string>();

export async function ensureDemoAccountOnce(demo: DemoAccount, password: string) {
  if (ensured.has(demo.email)) return;
  const client = await pool().connect();
  try {
    const { userId } = await ensureDemoAccount(client, demo, password);
    await fillDemoData(userId, demo);
    ensured.add(demo.email);
  } catch (error) {
    // Přihlášení necháme proběhnout; když účet opravdu chybí, Neon Auth vrátí špatné heslo.
    console.error("demo účet:", error);
  } finally {
    client.release();
  }
}
