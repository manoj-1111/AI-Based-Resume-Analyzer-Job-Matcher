import { NextRequest } from "next/server";
import { db } from "@/db";
import { applications, jobs, resumes } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  jobId: z.string().uuid(),
  resumeId: z.string().uuid().optional().nullable(),
  status: z.enum(["Interested", "Applied", "Shortlisted", "Interview", "Selected", "Rejected"]).optional().default("Interested"),
  appliedDate: z.string().optional().nullable(),
  interviewDate: z.string().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        resumeId: applications.resumeId,
        status: applications.status,
        appliedDate: applications.appliedDate,
        interviewDate: applications.interviewDate,
        notes: applications.notes,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
        jobTitle: jobs.title,
        company: jobs.company,
        location: jobs.location,
        resumeFileName: resumes.fileName,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .leftJoin(resumes, eq(applications.resumeId, resumes.id))
      .where(eq(applications.userId, user.id))
      .orderBy(desc(applications.updatedAt));

    return Response.json({ applications: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });

    const data = parsed.data;

    // Verify job exists
    const [job] = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, data.jobId)).limit(1);
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });

    // Verify resume ownership if provided
    if (data.resumeId) {
      const [resume] = await db.select({ id: resumes.id }).from(resumes)
        .where(and(eq(resumes.id, data.resumeId), eq(resumes.userId, user.id))).limit(1);
      if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });
    }

    const [app] = await db.insert(applications).values({
      userId: user.id,
      jobId: data.jobId,
      resumeId: data.resumeId || null,
      status: data.status || "Interested",
      appliedDate: data.appliedDate ? new Date(data.appliedDate) : null,
      interviewDate: data.interviewDate ? new Date(data.interviewDate) : null,
      notes: data.notes || null,
    }).returning();

    return Response.json({ application: app });
  } catch (error) {
    return handleApiError(error);
  }
}
