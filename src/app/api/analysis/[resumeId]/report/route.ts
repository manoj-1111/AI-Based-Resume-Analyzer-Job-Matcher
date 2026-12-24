import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumeAnalyses } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";

export const runtime = "nodejs";

// Alias: GET /api/analysis/{resume_id}/report -> returns latest report for resume
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> }
) {
  try {
    const user = await requireUser();
    const { resumeId } = await params;
    const [latest] = await db
      .select({ id: resumeAnalyses.id })
      .from(resumeAnalyses)
      .where(and(eq(resumeAnalyses.resumeId, resumeId), eq(resumeAnalyses.userId, user.id)))
      .orderBy(desc(resumeAnalyses.createdAt))
      .limit(1);
    if (!latest) return Response.json({ error: "No analysis found for this resume" }, { status: 404 });

    // Redirect to the canonical report endpoint
    return Response.redirect(new URL(`/api/reports/${latest.id}`, _req.url), 302);
  } catch (error) {
    return handleApiError(error);
  }
}
