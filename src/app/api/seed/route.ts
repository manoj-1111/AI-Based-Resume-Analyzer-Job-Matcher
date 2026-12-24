import { handleApiError } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export async function POST() {
  try {
    const result = await ensureSeedData();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    const result = await ensureSeedData();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return handleApiError(error);
  }
}
