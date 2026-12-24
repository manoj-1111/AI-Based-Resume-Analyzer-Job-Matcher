import { db } from "@/db";
import { users, resumes, jobs, jobMatches, applications, resumeAnalyses } from "@/db/schema";
import { requireAdmin, handleApiError } from "@/lib/auth";
import { count, desc, sql } from "drizzle-orm";

export async function GET() {
  try {
    await requireAdmin();

    const [userCount] = await db.select({ value: count() }).from(users);
    const [resumeCount] = await db.select({ value: count() }).from(resumes);
    const [jobCount] = await db.select({ value: count() }).from(jobs);
    const [matchCount] = await db.select({ value: count() }).from(jobMatches);
    const [appCount] = await db.select({ value: count() }).from(applications);
    const [analysisCount] = await db.select({ value: count() }).from(resumeAnalyses);

    const recentUsers = await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    }).from(users).orderBy(desc(users.createdAt)).limit(10);

    const recentApplications = await db.select({
      id: applications.id,
      status: applications.status,
      createdAt: applications.createdAt,
      userId: applications.userId,
      jobId: applications.jobId,
    }).from(applications).orderBy(desc(applications.createdAt)).limit(10);

    return Response.json({
      stats: {
        users: Number(userCount.value),
        resumes: Number(resumeCount.value),
        jobs: Number(jobCount.value),
        matches: Number(matchCount.value),
        applications: Number(appCount.value),
        analyses: Number(analysisCount.value),
      },
      recentUsers,
      recentApplications,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
