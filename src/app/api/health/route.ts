import { db, getDatabaseUrl } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

function getErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const err = error as { code?: unknown; cause?: unknown };
  if (typeof err.code === "string") return err.code;
  if (err.cause && typeof err.cause === "object") {
    const cause = err.cause as { code?: unknown };
    if (typeof cause.code === "string") return cause.code;
  }
  return null;
}

export async function GET() {
  const databaseConfigured = Boolean(getDatabaseUrl());
  if (!databaseConfigured) {
    return Response.json(
      { ok: false, databaseConfigured: false, schemaReady: false, reason: "missing_database_url" },
      { status: 503 }
    );
  }

  try {
    await db.execute(sql`select 1`);
  } catch (error) {
    return Response.json(
      {
        ok: false,
        databaseConfigured: true,
        schemaReady: false,
        reason: "db_connection_failed",
        errorCode: getErrorCode(error),
      },
      { status: 503 }
    );
  }

  try {
    await db.execute(sql`select 1 from users limit 1`);
    return Response.json({ ok: true, databaseConfigured: true, schemaReady: true });
  } catch (error) {
    const code = getErrorCode(error);
    return Response.json(
      {
        ok: false,
        databaseConfigured: true,
        schemaReady: false,
        reason: code === "42P01" ? "schema_missing" : "schema_check_failed",
        errorCode: code,
      },
      { status: 503 }
    );
  }
}
