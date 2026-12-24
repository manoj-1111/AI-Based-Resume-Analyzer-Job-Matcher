import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumeAnalyses, resumes } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and } from "drizzle-orm";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ analysisId: string }> }
) {
  try {
    const user = await requireUser();
    const { analysisId } = await params;

    const [row] = await db
      .select({
        analysis: resumeAnalyses,
        resume: {
          id: resumes.id,
          fileName: resumes.fileName,
          fileType: resumes.fileType,
          createdAt: resumes.createdAt,
          parsedJson: resumes.parsedJson,
          extractedText: resumes.extractedText,
        },
      })
      .from(resumeAnalyses)
      .innerJoin(resumes, eq(resumeAnalyses.resumeId, resumes.id))
      .where(and(eq(resumeAnalyses.id, analysisId), eq(resumeAnalyses.userId, user.id)))
      .limit(1);

    if (!row) return Response.json({ error: "Analysis not found" }, { status: 404 });

    return Response.json(row);
  } catch (error) {
    return handleApiError(error);
  }
}
