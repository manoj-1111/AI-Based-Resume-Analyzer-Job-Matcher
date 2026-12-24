import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumes, jobMatches, jobs } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";
import type { ParsedResume } from "@/db/schema";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> }
) {
  try {
    const user = await requireUser();
    const { resumeId } = await params;

    const [resume] = await db.select().from(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, user.id))).limit(1);
    if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });

    const parsed = resume.parsedJson as ParsedResume | null;
    if (!parsed) return Response.json({ error: "Resume data not available" }, { status: 400 });

    // Get top missing skills from matches
    const matches = await db
      .select({ missingSkills: jobMatches.missingSkills, jobTitle: jobs.title })
      .from(jobMatches)
      .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
      .where(and(eq(jobMatches.resumeId, resumeId), eq(jobMatches.userId, user.id)))
      .orderBy(desc(jobMatches.matchScore))
      .limit(5);

    const missingSkillCounts: Record<string, number> = {};
    for (const m of matches) {
      for (const s of ((m.missingSkills as string[]) || [])) {
        missingSkillCounts[s] = (missingSkillCounts[s] || 0) + 1;
      }
    }
    const topMissing = Object.entries(missingSkillCounts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([s]) => s);
    const topJobTitle = matches[0]?.jobTitle || "your target role";

    // Summary suggestion
    const name = parsed.fullName || "Candidate";
    const topSkills = parsed.skills.slice(0, 5);
    const yearsHint = parsed.experience.length > 0 ? `${parsed.experience.length}+ role${parsed.experience.length > 1 ? "s" : ""} of hands-on experience` : "hands-on project experience";
    const summarySuggestion = parsed.summary
      ? {
          original: parsed.summary,
          suggested: buildImprovedSummary(parsed, topJobTitle),
          note: "Refined for clarity and keyword alignment. Review and edit to ensure it accurately reflects your background.",
        }
      : {
          original: null,
          suggested: `Motivated ${topJobTitle.toLowerCase().includes("engineer") || topJobTitle.toLowerCase().includes("developer") ? "software professional" : "professional"} with ${yearsHint}${topSkills.length ? ` in ${topSkills.slice(0, 4).join(", ")}` : ""}. Skilled at building practical solutions, learning quickly, and collaborating across teams to deliver measurable results. Seeking an opportunity to contribute as a ${topJobTitle}.`,
          note: "Draft summary based on detected resume content. Replace bracketed/general claims with your own specifics before using.",
        };

    // Bullet improvements
    const bulletSuggestions = parsed.experience.slice(0, 3).flatMap((exp) => {
      const bullets = exp.bullets.slice(0, 2);
      return bullets.map((b) => ({
        role: `${exp.title}${exp.company && exp.company !== "Not specified" ? ` at ${exp.company}` : ""}`,
        original: b,
        suggested: improveBullet(b),
        note: "Suggested rewrite uses stronger action framing. Add real metrics/outcomes from your work before using.",
      }));
    }).slice(0, 5);

    // If no bullets, suggest templates
    if (bulletSuggestions.length === 0 && parsed.experience.length > 0) {
      parsed.experience.slice(0, 2).forEach((exp) => {
        bulletSuggestions.push({
          role: exp.title,
          original: "(No bullet found)",
          suggested: `Built and delivered [specific feature/task] using [tools/skills], improving [metric/outcome] by [X%].`,
          note: "Template only — replace placeholders with your real accomplishments. Do not invent metrics.",
        });
      });
    }

    // Skill recommendations
    const skillRecommendations = {
      current: parsed.skills.slice(0, 20),
      recommended: topMissing.filter((s) => !parsed.skills.map((x) => x.toLowerCase()).includes(s.toLowerCase())).slice(0, 8),
      note: "Recommended skills are based on gaps against jobs you matched. Only add skills you actually have or are actively learning (and label them honestly).",
    };

    // Project improvements
    const projectSuggestions = parsed.projects.slice(0, 3).map((p) => ({
      name: p.name,
      original: p.description || "(No description)",
      suggested: p.description
        ? improveProjectDescription(p, parsed.skills)
        : `Built ${p.name} using ${p.technologies.length ? p.technologies.join(", ") : "[technologies]"}. Implemented [key feature] to solve [problem], resulting in [outcome].`,
      note: "Review and replace placeholders with factual details.",
    }));

    // Grammar/readability suggestions (rule-based)
    const grammarSuggestions: string[] = [];
    const text = resume.extractedText || "";
    if (/\b(i|me|my)\b/i.test(text.slice(0, 2000))) grammarSuggestions.push("Avoid first-person pronouns (I, me, my) in resume bullets; use action-led phrasing.");
    if (/\bresponsible for\b/i.test(text)) grammarSuggestions.push("Replace 'responsible for' with action verbs like 'built', 'led', 'delivered', or 'implemented'.");
    if (!/[.!?]\s/.test(text.slice(0, 500))) grammarSuggestions.push("Ensure sentences and bullets end with consistent punctuation.");
    if (/\s{2,}/.test(text)) grammarSuggestions.push("Remove extra spaces and keep formatting consistent.");
    if (/\bvery\b|\breally\b|\bquite\b/i.test(text)) grammarSuggestions.push("Reduce vague intensifiers (very, really) and use specific evidence instead.");
    if (grammarSuggestions.length === 0) grammarSuggestions.push("No obvious grammar/readability flags detected by rule-based checks. Still proofread manually for tone and consistency.");

    // Keyword optimization
    const keywordSuggestions = {
      missingHighValue: topMissing.slice(0, 8),
      tips: [
        topMissing.length > 0 ? `Naturally include relevant missing keywords where truthful: ${topMissing.slice(0, 5).join(", ")}.` : "Your keyword coverage looks reasonable for matched jobs.",
        "Mirror the language of target job descriptions in your summary and experience bullets (only where accurate).",
        "Use both acronyms and full forms where appropriate (e.g., 'Amazon Web Services (AWS)').",
        "Place your strongest skills in the Skills section and reinforce them in experience bullets.",
      ],
    };

    // Formatting recommendations
    const formattingRecommendations: string[] = [];
    if ((parsed.experience || []).some((e) => e.bullets.length === 0)) formattingRecommendations.push("Add 3-5 bullet points under each experience entry.");
    if (!parsed.summary) formattingRecommendations.push("Add a professional summary section near the top.");
    if (parsed.skills.length < 8) formattingRecommendations.push("Expand your Skills section with relevant tools and technologies.");
    if (parsed.projects.length === 0) formattingRecommendations.push("Add a Projects section with 2-3 relevant projects.");
    if (!parsed.email || !parsed.phone) formattingRecommendations.push("Ensure email and phone number are clearly visible at the top.");
    if ((resume.extractedText || "").split(/\s+/).length > 1200) formattingRecommendations.push("Consider tightening the resume to 1-2 pages (roughly 400-900 words).");
    if ((resume.extractedText || "").split(/\s+/).length < 200) formattingRecommendations.push("Your resume appears short; add more detail about impact, projects, and skills.");
    if (formattingRecommendations.length === 0) formattingRecommendations.push("Formatting looks generally solid. Keep section headings standard and consistent.");

    return Response.json({
      resumeId,
      candidateName: parsed.fullName,
      targetRole: topJobTitle,
      summary: summarySuggestion,
      bullets: bulletSuggestions,
      skills: skillRecommendations,
      projects: projectSuggestions,
      grammar: grammarSuggestions,
      keywords: keywordSuggestions,
      formatting: formattingRecommendations,
      disclaimer: "Suggestions are generated from your resume content using rule-based analysis. Review every suggestion carefully and only use changes that are true to your experience. Do not add fabricated roles, metrics, or credentials.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function buildImprovedSummary(parsed: ParsedResume, targetRole: string): string {
  const topSkills = parsed.skills.slice(0, 5);
  const expCount = parsed.experience.length;
  const hasProjects = parsed.projects.length > 0;
  const edu = parsed.education[0];
  const bits: string[] = [];
  bits.push(`Results-oriented ${targetRole.toLowerCase().includes("developer") || targetRole.toLowerCase().includes("engineer") ? "software professional" : "professional"}`);
  if (expCount > 0) bits.push(`with experience across ${expCount} role${expCount > 1 ? "s" : ""}`);
  if (topSkills.length) bits.push(`and strengths in ${topSkills.slice(0, 4).join(", ")}`);
  let sentence1 = bits.join(" ") + ".";
  let sentence2 = hasProjects
    ? "Proven ability to build practical projects and translate requirements into reliable solutions."
    : "Focused on writing clean, maintainable work and delivering measurable outcomes.";
  let sentence3 = `Seeking to contribute as a ${targetRole} by applying technical skills and a growth mindset.`;
  if (edu && edu.degree && edu.degree !== "Not specified") {
    sentence2 = `Background includes ${edu.degree}${edu.institution && edu.institution !== "Not specified" ? ` from ${edu.institution}` : ""}, with a focus on practical, outcome-driven work.`;
  }
  return `${sentence1} ${sentence2} ${sentence3}`;
}

function improveBullet(bullet: string): string {
  let b = bullet.trim();
  // Remove leading weak phrases
  b = b.replace(/^(responsible for|worked on|helped with|tasked with|involved in)\s+/i, "");
  // Capitalize first letter
  b = b.charAt(0).toUpperCase() + b.slice(1);
  // Ensure it starts with an action-ish verb (simple heuristic)
  const startsWithVerb = /^(Built|Developed|Created|Designed|Implemented|Led|Managed|Improved|Optimized|Reduced|Increased|Delivered|Automated|Analyzed|Launched|Deployed|Integrated|Collaborated|Engineered|Streamlined|Drove|Owned|Resolved|Supported|Contributed)/.test(b);
  if (!startsWithVerb) {
    b = `Delivered ${b.charAt(0).toLowerCase() + b.slice(1)}`;
  }
  // Add metric placeholder hint if no numbers
  if (!/\d/.test(b)) {
    b = b.replace(/[.]+$/, "") + " — resulting in [add measurable outcome, e.g., X% improvement].";
  }
  return b;
}

function improveProjectDescription(p: { name: string; description: string; technologies: string[] }, skills: string[]): string {
  const tech = p.technologies.length > 0 ? p.technologies.join(", ") : skills.slice(0, 3).join(", ") || "[technologies]";
  const base = p.description.trim();
  const hasMetric = /\d/.test(base);
  let improved = base;
  if (!/^(Built|Developed|Created|Designed|Implemented)/i.test(improved)) {
    improved = `Built ${p.name}: ${improved.charAt(0).toLowerCase()}${improved.slice(1)}`;
  }
  if (!improved.includes(tech.split(",")[0]) && p.technologies.length > 0) {
    improved = improved.replace(/[.]+$/, "") + `. Technologies: ${tech}.`;
  }
  if (!hasMetric) {
    improved = improved.replace(/[.]+$/, "") + " (Add a measurable outcome or user impact if available.)";
  }
  return improved;
}
