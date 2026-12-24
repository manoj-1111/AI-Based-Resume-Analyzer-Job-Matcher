import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumes, jobs, jobMatches } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";
import type { ParsedResume } from "@/db/schema";
import { normalizeSkill, extractSkillsFromText } from "@/lib/skills";

const ROLE_SKILLS: Record<string, string[]> = {
  "frontend developer": ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind CSS", "Git", "REST API", "Testing"],
  "backend developer": ["Node.js", "Express.js", "SQL", "PostgreSQL", "REST API", "Docker", "Git", "CI/CD", "Authentication", "Testing"],
  "full stack developer": ["JavaScript", "TypeScript", "React", "Node.js", "SQL", "REST API", "Git", "Docker", "Next.js", "Testing"],
  "python developer": ["Python", "Flask", "Django", "SQL", "REST API", "Git", "Docker", "PostgreSQL", "Testing", "CI/CD"],
  "data analyst": ["SQL", "Excel", "Python", "Pandas", "Data Analysis", "Data Visualization", "Statistics", "Power BI", "Tableau", "Communication"],
  "machine learning engineer": ["Python", "Machine Learning", "Scikit-learn", "Pandas", "NumPy", "Deep Learning", "PyTorch", "TensorFlow", "MLOps", "SQL"],
  "devops engineer": ["Linux", "Docker", "Kubernetes", "CI/CD", "AWS", "Terraform", "Git", "Nginx", "Python", "Monitoring"],
  "java developer": ["Java", "Spring Boot", "SQL", "REST API", "Git", "Microservices", "Docker", "Testing", "PostgreSQL", "CI/CD"],
  "cloud engineer": ["AWS", "Linux", "Docker", "Kubernetes", "Terraform", "CI/CD", "Networking", "Python", "Security", "Monitoring"],
  "ui/ux designer": ["Figma", "User Research", "Wireframing", "Prototyping", "Visual Design", "Communication", "HTML", "CSS", "Accessibility", "Design Systems"],
};

function resolveTargetRole(targetRole: string | null, jobTitle: string | null): { role: string; required: string[] } {
  const candidate = (targetRole || jobTitle || "").toLowerCase().trim();
  if (candidate) {
    for (const [role, skills] of Object.entries(ROLE_SKILLS)) {
      if (candidate.includes(role) || role.includes(candidate)) {
        return { role: role.replace(/\b\w/g, (c) => c.toUpperCase()), required: skills };
      }
    }
    // partial match
    for (const [role, skills] of Object.entries(ROLE_SKILLS)) {
      const roleWords = role.split(" ");
      const hits = roleWords.filter((w) => candidate.includes(w)).length;
      if (hits >= 2) return { role: role.replace(/\b\w/g, (c) => c.toUpperCase()), required: skills };
    }
  }
  return { role: targetRole || jobTitle || "Software Professional", required: ["Communication", "Problem Solving", "Git", "SQL", "Testing"] };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> }
) {
  try {
    const user = await requireUser();
    const { resumeId } = await params;
    const url = new URL(req.url);
    const jobId = url.searchParams.get("jobId");
    const targetRoleParam = url.searchParams.get("targetRole");

    const [resume] = await db.select().from(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, user.id))).limit(1);
    if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });

    const parsed = resume.parsedJson as ParsedResume | null;
    const resumeSkills = [...new Set([...(parsed?.skills || []), ...(parsed?.softSkills || []), ...extractSkillsFromText(resume.extractedText || "").all].map(normalizeSkill))];

    let targetRole = targetRoleParam;
    let requiredSkills: string[] = [];
    let jobTitle: string | null = null;
    let jobCompany: string | null = null;

    if (jobId) {
      const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
      if (job) {
        jobTitle = job.title;
        jobCompany = job.company;
        requiredSkills = [...new Set([...(job.requiredSkills as string[] || []), ...(job.preferredSkills as string[] || [])].map(normalizeSkill))];
        if (!targetRole) targetRole = job.title;
      }
    }

    if (requiredSkills.length === 0) {
      // Try to infer from best match
      if (!targetRole) {
        const [bestMatch] = await db
          .select({ jobTitle: jobs.title, required: jobs.requiredSkills, preferred: jobs.preferredSkills })
          .from(jobMatches)
          .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
          .where(and(eq(jobMatches.resumeId, resumeId), eq(jobMatches.userId, user.id)))
          .orderBy(desc(jobMatches.matchScore))
          .limit(1);
        if (bestMatch) {
          targetRole = bestMatch.jobTitle;
          jobTitle = bestMatch.jobTitle;
          requiredSkills = [...new Set([...(bestMatch.required as string[] || []), ...(bestMatch.preferred as string[] || [])].map(normalizeSkill))];
        }
      }
      if (requiredSkills.length === 0) {
        const resolved = resolveTargetRole(targetRole, jobTitle);
        targetRole = resolved.role;
        requiredSkills = resolved.required;
      }
    } else {
      const resolved = resolveTargetRole(targetRole, jobTitle);
      targetRole = resolved.role;
    }

    const resumeSkillLower = new Set(resumeSkills.map((s) => s.toLowerCase()));
    const existingSkills = requiredSkills.filter((s) => resumeSkillLower.has(normalizeSkill(s).toLowerCase()));
    const missingSkills = requiredSkills.filter((s) => !resumeSkillLower.has(normalizeSkill(s).toLowerCase()));
    // Skills the candidate has that aren't in the target list (bonus)
    const extraSkills = resumeSkills.filter((s) => !requiredSkills.map((r) => r.toLowerCase()).includes(s.toLowerCase()));

    const gapPercent = requiredSkills.length === 0 ? 0 : Math.round((missingSkills.length / requiredSkills.length) * 100);
    const readinessScore = 100 - gapPercent;

    // Prioritize missing skills: required-ish ones first (we don't have that distinction here, so keep order)
    const priority = missingSkills.slice(0, 5);

    return Response.json({
      targetRole,
      jobTitle,
      jobCompany,
      requiredSkills,
      existingSkills,
      missingSkills,
      extraSkills: extraSkills.slice(0, 15),
      gapPercent,
      readinessScore,
      priority,
      summary: missingSkills.length === 0
        ? `You already cover the core skills for ${targetRole}. Focus on deepening expertise and showcasing impact.`
        : `You have ${existingSkills.length} of ${requiredSkills.length} key skills for ${targetRole}. Focus next on: ${priority.slice(0, 3).join(", ")}.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
