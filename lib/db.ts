import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Připojení se vytváří až při prvním dotazu, aby build proběhl i bez DATABASE_URL.
let instance: NodePgDatabase<typeof schema> | undefined;
let poolInstance: Pool | undefined;

/** Sdílený pool spojení (pro místa, kde je potřeba přímo pg, např. lib/demo-ensure.ts). */
export function pool() {
  poolInstance ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  return poolInstance;
}

export function db() {
  instance ??= drizzle(pool(), { schema });
  return instance;
}
