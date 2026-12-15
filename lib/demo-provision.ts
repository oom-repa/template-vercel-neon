// Idempotentní založení demo účtu přímo ve schématu neon_auth (Neon Auth = Managed Better Auth,
// uživatelé i hesla žijí v databázi appky: neon_auth."user" a neon_auth.account).
// Proč přímý zápis a ne sign-up přes Neon Auth API: nezávisí na trusted domains, na blokujícím
// webhooku user.before_create (ALLOWED_EMAILS) ani na ověřování e-mailu – funguje i na preview.
// Heslo ukládáme stejně jako Better Auth (credential účet, scrypt „salt:klíč“ v hexu,
// N=16384 r=16 p=1 dkLen=64, heslo v NFKC – @better-auth/utils/password; kompatibilitu hlídá test).
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import type { DemoAccount } from "./demo-accounts.ts";

const SCRYPT = { N: 16384, r: 16, p: 1, dkLen: 64 };

/**
 * Skutečné heslo demo účtů: env `DEMO_PASSWORD` (pokud ho appka už má), jinak odvozené
 * z DATABASE_URL jako tajemství cookies v lib/auth.ts – nic dalšího se nenastavuje.
 * Kdo zná DATABASE_URL, má stejně přístup ke všemu.
 */
export function demoPassword() {
  return (
    process.env.DEMO_PASSWORD ||
    createHash("sha256").update(`${process.env.DATABASE_URL}:demo`).digest("base64url").slice(0, 32)
  );
}

function scryptKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      SCRYPT.dkLen,
      { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 128 * SCRYPT.N * SCRYPT.r * 2 },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });
}

/** Hash hesla ve formátu Better Auth: `salt:klíč` (obojí hex). */
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptKey(password, salt)).toString("hex")}`;
}

/** Ověří heslo proti hashi ve formátu Better Auth; neplatný hash = false. */
export async function verifyPassword(hash: string | null | undefined, password: string) {
  const [salt, key] = String(hash ?? "").split(":");
  if (!salt || !key) return false;
  const actual = Buffer.from((await scryptKey(password, salt)).toString("hex"));
  const expected = Buffer.from(key);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

type Client = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

async function columns(client: Client, table: string) {
  const { rows } = await client.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = 'neon_auth' AND table_name = $1`,
    [table],
  );
  return new Set(rows.map((r) => String(r.column_name)));
}

/** INSERT jen se sloupci, které v tabulce opravdu jsou (schéma spravuje Neon Auth). */
async function insert(client: Client, table: string, existing: Set<string>, values: Record<string, unknown>) {
  const entries = Object.entries(values).filter(([column]) => existing.has(column));
  const names = entries.map(([column]) => `"${column}"`).join(", ");
  const params = entries.map((_, i) => `$${i + 1}`).join(", ");
  await client.query(`INSERT INTO neon_auth."${table}" (${names}) VALUES (${params})`, entries.map(([, v]) => v));
}

/**
 * Zajistí demo účet: chybějící založí jako ověřený, existujícímu srovná jméno a heslo na `password`.
 * `client` je připojený pg PoolClient (kvůli transakci). Vrací id uživatele a zda byl účet nově založen.
 */
export async function ensureDemoAccount(client: Client, demo: DemoAccount, password: string) {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`demo-account:${demo.email}`]);
    const userColumns = await columns(client, "user");
    const accountColumns = await columns(client, "account");
    if (!userColumns.has("email") || !accountColumns.has("password")) {
      throw new Error("Schéma neon_auth nemá tabulky user/account – je Neon Auth zapnutý?");
    }
    const now = new Date();
    let { rows } = await client.query(`SELECT id::text AS id FROM neon_auth."user" WHERE lower(email) = $1`, [demo.email]);
    let userId = rows[0]?.id as string | undefined;
    const created = !userId;
    if (!userId) {
      userId = randomUUID();
      await insert(client, "user", userColumns, {
        id: userId,
        name: demo.name,
        email: demo.email,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await client.query(`UPDATE neon_auth."user" SET name = $1 WHERE id::text = $2 AND name IS DISTINCT FROM $1`, [
        demo.name,
        userId,
      ]);
    }

    ({ rows } = await client.query(
      `SELECT id::text AS id, password FROM neon_auth.account WHERE "userId"::text = $1 AND "providerId" = 'credential'`,
      [userId],
    ));
    if (!rows[0]) {
      await insert(client, "account", accountColumns, {
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: await hashPassword(password),
        createdAt: now,
        updatedAt: now,
      });
    } else if (!(await verifyPassword(rows[0].password as string, password))) {
      // Heslo se změnilo (jiné DEMO_PASSWORD / DATABASE_URL) → srovnáme.
      await client.query(`UPDATE neon_auth.account SET password = $1 WHERE id::text = $2`, [
        await hashPassword(password),
        rows[0].id,
      ]);
    }
    await client.query("COMMIT");
    return { userId, created };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
