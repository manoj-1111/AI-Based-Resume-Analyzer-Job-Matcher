import { NextRequest } from "next/server";
import { db } from "@/db";
import { savedJobs, jobs } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select({
        id: savedJobs.id,
        jobId: savedJobs.jobId,
        createdAt: savedJobs.createdAt,
        title: jobs.title,
        company: jobs.company,
        location: jobs.location,
        experienceLevel: jobs.experienceLevel,
        category: jobs.category,
      })
      .from(savedJobs)
      .innerJoin(jobs, eq(savedJobs.jobId, jobs.id))
      .where(eq(savedJobs.userId, user.id))
      .orderBy(desc(savedJobs.createdAt));
    return Response.json({ savedJobs: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const jobId = String(body.jobId || "");
    if (!jobId) return Response.json({ error: "jobId is required" }, { status: 400 });

    const [job] = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, jobId)).limit(1);
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });

    const [existing] = await db.select({ id: savedJobs.id }).from(savedJobs)
      .where(and(eq(savedJobs.userId, user.id), eq(savedJobs.jobId, jobId))).limit(1);
    if (existing) {
      await db.delete(savedJobs).where(eq(savedJobs.id, existing.id));
      return Response.json({ saved: false });
    }

    await db.insert(savedJobs).values({ userId: user.id, jobId });
    return Response.json({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
