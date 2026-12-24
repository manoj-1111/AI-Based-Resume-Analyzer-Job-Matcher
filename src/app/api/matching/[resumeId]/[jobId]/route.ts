import { NextRequest } from "next/server";
import { db } from "@/db";
import { jobMatches, jobs, resumes } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and } from "drizzle-orm";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ resumeId: string; jobId: string }> }
) {
  try {
    const user = await requireUser();
    const { resumeId, jobId } = await params;

    const [row] = await db
      .select({
        match: jobMatches,
        job: jobs,
        resume: {
          id: resumes.id,
          fileName: resumes.fileName,
          parsedJson: resumes.parsedJson,
        },
      })
      .from(jobMatches)
      .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
      .innerJoin(resumes, eq(jobMatches.resumeId, resumes.id))
      .where(
        and(
          eq(jobMatches.resumeId, resumeId),
          eq(jobMatches.jobId, jobId),
          eq(jobMatches.userId, user.id)
        )
      )
      .limit(1);

    if (!row) return Response.json({ error: "Match not found" }, { status: 404 });
    return Response.json(row);
  } catch (error) {
    return handleApiError(error);
  }
}
