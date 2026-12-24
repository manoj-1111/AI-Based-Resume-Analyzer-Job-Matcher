import { db } from "@/db";
import { resumes, resumeAnalyses, jobs, jobMatches, applications, savedJobs } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, desc, count, avg } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireUser();

    const [resumeCount] = await db.select({ value: count() }).from(resumes).where(eq(resumes.userId, user.id));
    const [analysisCount] = await db.select({ value: count() }).from(resumeAnalyses).where(eq(resumeAnalyses.userId, user.id));
    const [matchCount] = await db.select({ value: count() }).from(jobMatches).where(eq(jobMatches.userId, user.id));
    const [appCount] = await db.select({ value: count() }).from(applications).where(eq(applications.userId, user.id));

    const recentAnalyses = await db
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
      .limit(10);

    const topMatches = await db
      .select({
        id: jobMatches.id,
        jobId: jobMatches.jobId,
        resumeId: jobMatches.resumeId,
        matchScore: jobMatches.matchScore,
        missingSkills: jobMatches.missingSkills,
        matchedSkills: jobMatches.matchedSkills,
        jobTitle: jobs.title,
        company: jobs.company,
        location: jobs.location,
      })
      .from(jobMatches)
      .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
      .where(eq(jobMatches.userId, user.id))
      .orderBy(desc(jobMatches.matchScore))
      .limit(5);

    const recentApplications = await db
      .select({
        id: applications.id,
        status: applications.status,
        appliedDate: applications.appliedDate,
        updatedAt: applications.updatedAt,
        jobTitle: jobs.title,
        company: jobs.company,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(applications.userId, user.id))
      .orderBy(desc(applications.updatedAt))
      .limit(5);

    const userResumes = await db
      .select({
        id: resumes.id,
        fileName: resumes.fileName,
        createdAt: resumes.createdAt,
        parsedJson: resumes.parsedJson,
      })
      .from(resumes)
      .where(eq(resumes.userId, user.id))
      .orderBy(desc(resumes.createdAt))
      .limit(5);

    // Aggregate missing skills from top matches
    const missingSkillCounts: Record<string, number> = {};
    for (const m of topMatches) {
      const missing = (m.missingSkills as string[]) || [];
      for (const s of missing) {
        missingSkillCounts[s] = (missingSkillCounts[s] || 0) + 1;
      }
    }
    const topMissingSkills = Object.entries(missingSkillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([skill, count]) => ({ skill, count }));

    const avgScore = recentAnalyses.length > 0
      ? Math.round(recentAnalyses.reduce((sum, a) => sum + a.overallScore, 0) / recentAnalyses.length)
      : 0;
    const latestScore = recentAnalyses[0]?.overallScore ?? 0;
    const bestMatch = topMatches[0]?.matchScore ?? 0;

    return Response.json({
      stats: {
        resumes: Number(resumeCount.value),
        analyses: Number(analysisCount.value),
        matches: Number(matchCount.value),
        applications: Number(appCount.value),
        avgScore,
        latestScore,
        bestMatch,
      },
      recentAnalyses,
      topMatches,
      recentApplications,
      resumes: userResumes.map((r) => ({
        id: r.id,
        fileName: r.fileName,
        createdAt: r.createdAt,
        candidateName: (r.parsedJson as { fullName?: string } | null)?.fullName || null,
      })),
      topMissingSkills,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
