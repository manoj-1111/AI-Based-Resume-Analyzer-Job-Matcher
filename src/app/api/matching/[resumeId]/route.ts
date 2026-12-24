import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumes, jobs, jobMatches } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc, or } from "drizzle-orm";
import { matchResumeToJob } from "@/lib/matcher";
import type { ParsedResume } from "@/db/schema";
import { ensureSeedData } from "@/lib/seed";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> }
) {
  try {
    const user = await requireUser();
    const { resumeId } = await params;

    const [resume] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, user.id)))
      .limit(1);
    if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });

    const parsed = resume.parsedJson as ParsedResume | null;
    if (!parsed || !resume.extractedText) {
      return Response.json({ error: "Resume data is incomplete. Please re-upload." }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const specificJobId = (body as { jobId?: string }).jobId;

    let targetJobs;
    if (specificJobId) {
      const [job] = await db.select().from(jobs).where(eq(jobs.id, specificJobId)).limit(1);
      if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
      // access check
      if (!job.isSample && job.createdBy !== user.id && user.role !== "admin") {
        return Response.json({ error: "Forbidden" }, { status: 403 });
      }
      targetJobs = [job];
    } else {
      targetJobs = user.role === "admin"
        ? await db.select().from(jobs).orderBy(desc(jobs.createdAt))
        : await db.select().from(jobs).where(or(eq(jobs.isSample, true), eq(jobs.createdBy, user.id))).orderBy(desc(jobs.createdAt));
    }

    const results = [];
    for (const job of targetJobs) {
      const match = matchResumeToJob(parsed, resume.extractedText, {
        id: job.id,
        title: job.title,
        company: job.company,
        description: job.description,
        requiredSkills: (job.requiredSkills as string[]) || [],
        preferredSkills: (job.preferredSkills as string[]) || [],
        responsibilities: (job.responsibilities as string[]) || [],
        keywords: (job.keywords as string[]) || [],
        educationRequirement: job.educationRequirement,
        experienceLevel: job.experienceLevel,
      });

      // Upsert by (resumeId, jobId)
      const [existing] = await db
        .select({ id: jobMatches.id })
        .from(jobMatches)
        .where(and(eq(jobMatches.resumeId, resumeId), eq(jobMatches.jobId, job.id)))
        .limit(1);

      if (existing) {
        await db.update(jobMatches).set({
          matchScore: match.matchScore,
          matchedSkills: match.matchedSkills,
          missingSkills: match.missingSkills,
          partialSkills: match.partialSkills,
          relevantExperience: match.relevantExperience,
          skillGapPercent: match.skillGapPercent,
          recommendations: match.recommendations,
          breakdown: match.breakdown,
          createdAt: new Date(),
        }).where(eq(jobMatches.id, existing.id));
      } else {
        await db.insert(jobMatches).values({
          resumeId,
          jobId: job.id,
          userId: user.id,
          matchScore: match.matchScore,
          matchedSkills: match.matchedSkills,
          missingSkills: match.missingSkills,
          partialSkills: match.partialSkills,
          relevantExperience: match.relevantExperience,
          skillGapPercent: match.skillGapPercent,
          recommendations: match.recommendations,
          breakdown: match.breakdown,
        });
      }

      results.push({
        jobId: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        experienceLevel: job.experienceLevel,
        category: job.category,
        matchScore: match.matchScore,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        partialSkills: match.partialSkills,
        relevantExperience: match.relevantExperience,
        skillGapPercent: match.skillGapPercent,
        recommendations: match.recommendations,
        breakdown: match.breakdown,
        tfidfSimilarity: match.tfidfSimilarity,
        semanticSimilarity: match.semanticSimilarity,
      });
    }

    results.sort((a, b) => b.matchScore - a.matchScore);
    return Response.json({ matches: results });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> }
) {
  try {
    const user = await requireUser();
    const { resumeId } = await params;

    // Verify resume ownership
    const [resume] = await db.select({ id: resumes.id }).from(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, user.id))).limit(1);
    if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });

    const rows = await db
      .select({
        id: jobMatches.id,
        resumeId: jobMatches.resumeId,
        jobId: jobMatches.jobId,
        matchScore: jobMatches.matchScore,
        matchedSkills: jobMatches.matchedSkills,
        missingSkills: jobMatches.missingSkills,
        partialSkills: jobMatches.partialSkills,
        relevantExperience: jobMatches.relevantExperience,
        skillGapPercent: jobMatches.skillGapPercent,
        recommendations: jobMatches.recommendations,
        breakdown: jobMatches.breakdown,
        createdAt: jobMatches.createdAt,
        jobTitle: jobs.title,
        company: jobs.company,
        location: jobs.location,
        experienceLevel: jobs.experienceLevel,
        category: jobs.category,
        description: jobs.description,
      })
      .from(jobMatches)
      .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
      .where(and(eq(jobMatches.resumeId, resumeId), eq(jobMatches.userId, user.id)))
      .orderBy(desc(jobMatches.matchScore));

    return Response.json({ matches: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
