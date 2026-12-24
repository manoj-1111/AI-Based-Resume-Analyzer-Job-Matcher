import { db } from "@/db";
import { resumes, resumeAnalyses } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select({
        id: resumes.id,
        fileName: resumes.fileName,
        fileType: resumes.fileType,
        fileSize: resumes.fileSize,
        createdAt: resumes.createdAt,
        parsedJson: resumes.parsedJson,
      })
      .from(resumes)
      .where(eq(resumes.userId, user.id))
      .orderBy(desc(resumes.createdAt));

    // Attach latest analysis score per resume
    const analyses = await db
      .select({
        id: resumeAnalyses.id,
        resumeId: resumeAnalyses.resumeId,
        overallScore: resumeAnalyses.overallScore,
        atsScore: resumeAnalyses.atsScore,
        createdAt: resumeAnalyses.createdAt,
      })
      .from(resumeAnalyses)
      .where(eq(resumeAnalyses.userId, user.id))
      .orderBy(desc(resumeAnalyses.createdAt));

    const latestByResume = new Map<string, (typeof analyses)[number]>();
    for (const a of analyses) {
      if (!latestByResume.has(a.resumeId)) latestByResume.set(a.resumeId, a);
    }

    const result = rows.map((r) => {
      const parsed = r.parsedJson as { fullName?: string | null; skills?: string[] } | null;
      const latest = latestByResume.get(r.id);
      return {
        id: r.id,
        fileName: r.fileName,
        fileType: r.fileType,
        fileSize: r.fileSize,
        createdAt: r.createdAt,
        candidateName: parsed?.fullName || null,
        skillCount: parsed?.skills?.length || 0,
        latestAnalysis: latest
          ? { id: latest.id, overallScore: latest.overallScore, atsScore: latest.atsScore, createdAt: latest.createdAt }
          : null,
      };
    });

    return Response.json({ resumes: result });
  } catch (error) {
    return handleApiError(error);
  }
}
