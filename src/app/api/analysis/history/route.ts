import { db } from "@/db";
import { resumeAnalyses, resumes } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select({
        id: resumeAnalyses.id,
        resumeId: resumeAnalyses.resumeId,
        overallScore: resumeAnalyses.overallScore,
        atsScore: resumeAnalyses.atsScore,
        skillsScore: resumeAnalyses.skillsScore,
        experienceScore: resumeAnalyses.experienceScore,
        educationScore: resumeAnalyses.educationScore,
        formattingScore: resumeAnalyses.formattingScore,
        keywordScore: resumeAnalyses.keywordScore,
        createdAt: resumeAnalyses.createdAt,
        fileName: resumes.fileName,
      })
      .from(resumeAnalyses)
      .innerJoin(resumes, eq(resumeAnalyses.resumeId, resumes.id))
      .where(eq(resumeAnalyses.userId, user.id))
      .orderBy(desc(resumeAnalyses.createdAt))
      .limit(50);

    return Response.json({ history: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
