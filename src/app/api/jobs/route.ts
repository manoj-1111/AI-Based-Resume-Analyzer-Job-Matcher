import { NextRequest } from "next/server";
import { db } from "@/db";
import { jobs, jobSkills } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { desc, eq, or } from "drizzle-orm";
import { z } from "zod";
import { extractJobFieldsFromDescription } from "@/lib/matcher";
import { ensureSeedData } from "@/lib/seed";

const schema = z.object({
  title: z.string().min(2).max(200),
  company: z.string().min(1).max(200),
  location: z.string().max(200).optional().default("Remote"),
  experienceLevel: z.string().max(50).optional().default("Mid"),
  description: z.string().min(20).max(20000),
  requiredSkills: z.array(z.string()).optional().default([]),
  preferredSkills: z.array(z.string()).optional().default([]),
  educationRequirement: z.string().max(200).optional().nullable(),
  category: z.string().max(100).optional().default("General"),
});

export async function GET() {
  try {
    const user = await requireUser();
    await ensureSeedData();
    // Candidates see sample jobs + their own. Admins see all.
    const rows = user.role === "admin"
      ? await db.select().from(jobs).orderBy(desc(jobs.createdAt))
      : await db.select().from(jobs).where(or(eq(jobs.isSample, true), eq(jobs.createdBy, user.id))).orderBy(desc(jobs.createdAt));

    return Response.json({ jobs: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const data = parsed.data;
    const extracted = extractJobFieldsFromDescription(data.description);
    const requiredSkills = data.requiredSkills.length > 0 ? data.requiredSkills : extracted.requiredSkills;
    const preferredSkills = data.preferredSkills.length > 0 ? data.preferredSkills : extracted.preferredSkills;
    const keywords = [...new Set([...requiredSkills, ...preferredSkills, ...extracted.keywords])];

    const [job] = await db.insert(jobs).values({
      createdBy: user.id,
      title: data.title.trim(),
      company: data.company.trim(),
      location: data.location?.trim() || "Remote",
      experienceLevel: data.experienceLevel || "Mid",
      description: data.description.trim(),
      requiredSkills,
      preferredSkills,
      responsibilities: extracted.responsibilities,
      keywords,
      educationRequirement: data.educationRequirement || extracted.educationRequirement,
      category: data.category || "General",
      source: "user",
      isSample: false,
    }).returning();

    const skillRows = [
      ...requiredSkills.map((skill) => ({ jobId: job.id, skill, type: "required" })),
      ...preferredSkills.map((skill) => ({ jobId: job.id, skill, type: "preferred" })),
    ];
    if (skillRows.length > 0) await db.insert(jobSkills).values(skillRows);

    return Response.json({ job });
  } catch (error) {
    return handleApiError(error);
  }
}
