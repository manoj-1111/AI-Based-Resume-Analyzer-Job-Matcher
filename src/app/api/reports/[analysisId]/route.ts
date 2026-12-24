import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumeAnalyses, resumes, jobMatches, jobs, analysisReports } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";
import { generateAnalysisReportPdf } from "@/lib/report";
import type { ParsedResume, AnalysisBreakdown } from "@/db/schema";
import type { MatchResult } from "@/lib/matcher";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ analysisId: string }> }
) {
  try {
    const user = await requireUser();
    const { analysisId } = await params;

    const [row] = await db
      .select({
        analysis: resumeAnalyses,
        resume: resumes,
      })
      .from(resumeAnalyses)
      .innerJoin(resumes, eq(resumeAnalyses.resumeId, resumes.id))
      .where(and(eq(resumeAnalyses.id, analysisId), eq(resumeAnalyses.userId, user.id)))
      .limit(1);

    if (!row) return Response.json({ error: "Analysis not found" }, { status: 404 });

    // Best match for this resume (optional)
    const [bestMatchRow] = await db
      .select({
        match: jobMatches,
        job: jobs,
      })
      .from(jobMatches)
      .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
      .where(and(eq(jobMatches.resumeId, row.resume.id), eq(jobMatches.userId, user.id)))
      .orderBy(desc(jobMatches.matchScore))
      .limit(1);

    const parsed = (row.resume.parsedJson as ParsedResume) || ({} as ParsedResume);
    const breakdown = (row.analysis.breakdownJson as AnalysisBreakdown) || ({} as AnalysisBreakdown);

    let match: (MatchResult & { jobTitle: string; company: string }) | null = null;
    if (bestMatchRow) {
      match = {
        matchScore: bestMatchRow.match.matchScore,
        matchedSkills: (bestMatchRow.match.matchedSkills as string[]) || [],
        missingSkills: (bestMatchRow.match.missingSkills as string[]) || [],
        partialSkills: (bestMatchRow.match.partialSkills as string[]) || [],
        relevantExperience: (bestMatchRow.match.relevantExperience as string[]) || [],
        skillGapPercent: bestMatchRow.match.skillGapPercent,
        recommendations: (bestMatchRow.match.recommendations as string[]) || [],
        breakdown: bestMatchRow.match.breakdown as MatchResult["breakdown"],
        semanticSimilarity: 0,
        tfidfSimilarity: 0,
        jobTitle: bestMatchRow.job.title,
        company: bestMatchRow.job.company,
      };
      // pull similarity from breakdown/notes if stored differently; not critical
      const bd = bestMatchRow.match.breakdown as { keywords?: { evidence?: string[] } } | null;
      if (bd?.keywords?.evidence) {
        const tfidfLine = bd.keywords.evidence.find((e) => e.includes("TF-IDF"));
        const semLine = bd.keywords.evidence.find((e) => e.includes("Semantic"));
        const tfidfNum = tfidfLine?.match(/([\d.]+)%/);
        const semNum = semLine?.match(/([\d.]+)%/);
        if (tfidfNum) match.tfidfSimilarity = parseFloat(tfidfNum[1]);
        if (semNum) match.semanticSimilarity = parseFloat(semNum[1]);
      }
    }

    const pdfBytes = await generateAnalysisReportPdf({
      candidateName: parsed.fullName || user.name,
      candidateEmail: parsed.email || user.email,
      resumeFileName: row.resume.fileName,
      analyzedAt: new Date(row.analysis.createdAt).toLocaleString("en-US"),
      parsed,
      overallScore: row.analysis.overallScore,
      atsScore: row.analysis.atsScore,
      skillsScore: row.analysis.skillsScore,
      experienceScore: row.analysis.experienceScore,
      educationScore: row.analysis.educationScore,
      formattingScore: row.analysis.formattingScore,
      keywordScore: row.analysis.keywordScore,
      breakdown,
      suggestions: (row.analysis.suggestionsJson as string[]) || [],
      match,
    });

    // Record report
    await db.insert(analysisReports).values({
      analysisId,
      userId: user.id,
      reportPath: null,
    });

    const filename = `resume-analysis-${analysisId.slice(0, 8)}.pdf`;
    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBytes.byteLength),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
