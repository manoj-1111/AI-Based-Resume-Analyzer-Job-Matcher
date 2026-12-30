import { handleApiError } from "@/lib/auth";
import { ensureSchema } from "@/db/ensure-schema";
import { ensureSeedData } from "@/lib/seed";

export async function POST() {
  try {
    await ensureSchema();
    const result = await ensureSeedData();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    await ensureSchema();
    const result = await ensureSeedData();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return handleApiError(error);
  }
}
