import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumes, resumeAnalyses, extractedSkills, jobMatches } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";
import { unlink } from "fs/promises";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [resume] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, user.id)))
      .limit(1);

    if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });

    const analyses = await db
      .select()
      .from(resumeAnalyses)
      .where(and(eq(resumeAnalyses.resumeId, id), eq(resumeAnalyses.userId, user.id)))
      .orderBy(desc(resumeAnalyses.createdAt));

    const skills = await db
      .select()
      .from(extractedSkills)
      .where(eq(extractedSkills.resumeId, id));

    return Response.json({ resume, analyses, skills });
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
    const [resume] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, user.id)))
      .limit(1);

    if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });

    // Best-effort file removal
    try {
      await unlink(resume.filePath);
    } catch {
      // ignore missing file
    }

    await db.delete(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, user.id)));
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
