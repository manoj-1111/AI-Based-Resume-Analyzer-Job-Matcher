import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumes, resumeAnalyses } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";
import { analyzeResume } from "@/lib/analyzer";
import type { ParsedResume } from "@/db/schema";

export async function POST(
  _req: NextRequest,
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
    if (!resume.extractedText) return Response.json({ error: "Resume text not available. Please re-upload." }, { status: 400 });

    const parsed = (resume.parsedJson as ParsedResume) || null;
    if (!parsed) return Response.json({ error: "Parsed resume data not available." }, { status: 400 });

    const result = analyzeResume(parsed, resume.extractedText);

    const [analysis] = await db
      .insert(resumeAnalyses)
      .values({
        resumeId: resume.id,
        userId: user.id,
        overallScore: result.overallScore,
        atsScore: result.atsScore,
        skillsScore: result.skillsScore,
        experienceScore: result.experienceScore,
        educationScore: result.educationScore,
        formattingScore: result.formattingScore,
        keywordScore: result.keywordScore,
        breakdownJson: result.breakdown,
        suggestionsJson: result.suggestions,
      })
      .returning();

    return Response.json({ analysis });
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

    // Treat as "list analyses for resume"
    const rows = await db
      .select()
      .from(resumeAnalyses)
      .where(and(eq(resumeAnalyses.resumeId, resumeId), eq(resumeAnalyses.userId, user.id)))
      .orderBy(desc(resumeAnalyses.createdAt));

    return Response.json({ analyses: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
