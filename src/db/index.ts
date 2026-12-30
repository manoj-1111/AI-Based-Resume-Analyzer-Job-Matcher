import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

type DrizzleDb = ReturnType<typeof drizzle>;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: DrizzleDb;
  __arenaNextJsPostgresqlUrl?: string;
};

export function getDatabaseUrl(): string | undefined {
  const raw =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim();
  if (!raw) return undefined;
  // Strip accidental surrounding quotes from copied env values
  return raw.replace(/^["']|["']$/g, "");
}

function createPool(rawUrl: string): Pool {
  const isLocal = rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1");
  let connectionString = rawUrl;
  let ssl: false | { rejectUnauthorized: boolean } = false;

  if (!isLocal) {
    ssl = { rejectUnauthorized: false };
    try {
      const parsed = new URL(rawUrl);
      const sslMode = parsed.searchParams.get("sslmode");
      if (sslMode === "disable") {
        ssl = false;
      } else if (sslMode) {
        // pg overwrites the `ssl` option when `sslmode` is present in the URL.
        parsed.searchParams.delete("sslmode");
        connectionString = parsed.toString();
      }
    } catch {
      // Keep original connection string if URL parsing fails
    }
  }

  return new Pool({
    connectionString,
    ssl,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
}

function getDbInstance(): DrizzleDb {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error("DATABASE_URL is required to perform database operations");
  }

  if (
    !globalForDb.__arenaNextJsPostgresqlPool ||
    !globalForDb.__arenaNextJsPostgresqlDb ||
    globalForDb.__arenaNextJsPostgresqlUrl !== url
  ) {
    globalForDb.__arenaNextJsPostgresqlPool = createPool(url);
    globalForDb.__arenaNextJsPostgresqlDb = drizzle(globalForDb.__arenaNextJsPostgresqlPool);
    globalForDb.__arenaNextJsPostgresqlUrl = url;
  }

  return globalForDb.__arenaNextJsPostgresqlDb;
}

export const db: DrizzleDb = new Proxy({} as DrizzleDb, {
  get(_target, prop) {
    const instance = getDbInstance() as unknown as Record<PropertyKey, unknown>;
    const value = instance[prop];
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

