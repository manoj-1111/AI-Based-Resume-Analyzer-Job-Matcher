import { NextRequest } from "next/server";
import { db } from "@/db";
import { jobs, jobSkills } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { extractJobFieldsFromDescription } from "@/lib/matcher";

const schema = z.object({
  title: z.string().min(2).max(200).optional(),
  company: z.string().min(1).max(200).optional(),
  location: z.string().max(200).optional(),
  experienceLevel: z.string().max(50).optional(),
  description: z.string().min(20).max(20000).optional(),
  requiredSkills: z.array(z.string()).optional(),
  preferredSkills: z.array(z.string()).optional(),
  educationRequirement: z.string().max(200).optional().nullable(),
  category: z.string().max(100).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });

    // Access control: sample jobs visible to all authenticated users; user jobs only to owner/admin
    if (!job.isSample && job.createdBy !== user.id && user.role !== "admin") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    return Response.json({ job });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
    if (job.createdBy !== user.id && user.role !== "admin") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

    const data = parsed.data;
    const description = data.description ?? job.description;
    const extracted = extractJobFieldsFromDescription(description);
    const requiredSkills = data.requiredSkills ?? (data.description ? extracted.requiredSkills : (job.requiredSkills as string[]));
    const preferredSkills = data.preferredSkills ?? (data.description ? extracted.preferredSkills : (job.preferredSkills as string[]));
    const keywords = [...new Set([...requiredSkills, ...preferredSkills, ...extracted.keywords])];

    const [updated] = await db.update(jobs).set({
      title: data.title ?? job.title,
      company: data.company ?? job.company,
      location: data.location ?? job.location,
      experienceLevel: data.experienceLevel ?? job.experienceLevel,
      description,
      requiredSkills,
      preferredSkills,
      responsibilities: data.description ? extracted.responsibilities : job.responsibilities,
      keywords,
      educationRequirement: data.educationRequirement !== undefined ? data.educationRequirement : job.educationRequirement,
      category: data.category ?? job.category,
      updatedAt: new Date(),
    }).where(eq(jobs.id, id)).returning();

    // Refresh job_skills
    await db.delete(jobSkills).where(eq(jobSkills.jobId, id));
    const skillRows = [
      ...requiredSkills.map((skill) => ({ jobId: id, skill, type: "required" })),
      ...preferredSkills.map((skill) => ({ jobId: id, skill, type: "preferred" })),
    ];
    if (skillRows.length > 0) await db.insert(jobSkills).values(skillRows);

    return Response.json({ job: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
    if (job.createdBy !== user.id && user.role !== "admin") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    await db.delete(jobs).where(eq(jobs.id, id));
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
