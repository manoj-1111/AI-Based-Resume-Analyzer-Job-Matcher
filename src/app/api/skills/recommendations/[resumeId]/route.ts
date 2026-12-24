import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumes, jobs, jobMatches, learningRecommendations } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";
import type { ParsedResume, RoadmapStep } from "@/db/schema";
import { normalizeSkill } from "@/lib/skills";

const ROLE_SKILLS: Record<string, string[]> = {
  "frontend developer": ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind CSS", "Git", "REST API", "Testing"],
  "backend developer": ["Node.js", "Express.js", "SQL", "PostgreSQL", "REST API", "Docker", "Git", "CI/CD", "Authentication", "Testing"],
  "full stack developer": ["JavaScript", "TypeScript", "React", "Node.js", "SQL", "REST API", "Git", "Docker", "Next.js", "Testing"],
  "python developer": ["Python", "Flask", "Django", "SQL", "REST API", "Git", "Docker", "PostgreSQL", "Testing", "CI/CD"],
  "data analyst": ["SQL", "Excel", "Python", "Pandas", "Data Analysis", "Data Visualization", "Statistics", "Power BI", "Tableau"],
  "machine learning engineer": ["Python", "Machine Learning", "Scikit-learn", "Pandas", "NumPy", "Deep Learning", "PyTorch", "MLOps", "SQL"],
  "devops engineer": ["Linux", "Docker", "Kubernetes", "CI/CD", "AWS", "Terraform", "Git", "Nginx", "Python"],
  "java developer": ["Java", "Spring Boot", "SQL", "REST API", "Git", "Microservices", "Docker", "Testing", "CI/CD"],
  "cloud engineer": ["AWS", "Linux", "Docker", "Kubernetes", "Terraform", "CI/CD", "Python", "Security"],
};

const SKILL_RESOURCES: Record<string, string[]> = {
  "Python": ["Official Python tutorial (docs.python.org)", "Build small automation scripts"],
  "JavaScript": ["MDN JavaScript Guide", "Build interactive DOM projects"],
  "TypeScript": ["TypeScript Handbook", "Convert a JS project to TS"],
  "React": ["React official docs", "Build a multi-page SPA"],
  "Next.js": ["Next.js official tutorial", "Build a full-stack app with App Router"],
  "Node.js": ["Node.js docs", "Build a REST API"],
  "SQL": ["SQLZoo / Mode SQL tutorial", "Practice queries on a sample database"],
  "Docker": ["Docker getting started guide", "Containerize an existing app"],
  "Kubernetes": ["Kubernetes basics tutorial", "Deploy a containerized app to a local cluster"],
  "AWS": ["AWS Skill Builder fundamentals", "Deploy a small app using EC2/S3/Lambda"],
  "Machine Learning": ["Andrew Ng ML concepts", "Build a classifier with scikit-learn"],
  "Deep Learning": ["Neural networks fundamentals", "Build an image/text model with PyTorch"],
  "PyTorch": ["PyTorch tutorials", "Train a simple neural network"],
  "TensorFlow": ["TensorFlow tutorials", "Build and train a basic model"],
  "MLOps": ["Learn model versioning and deployment", "Deploy a model behind an API"],
  "Git": ["Pro Git book (free)", "Practice branching and pull requests"],
  "CI/CD": ["GitHub Actions docs", "Add a test-and-build pipeline to a project"],
  "Pandas": ["Pandas user guide", "Analyze a CSV dataset end-to-end"],
  "Data Visualization": ["Build charts with Matplotlib/Recharts", "Create a dashboard from real data"],
  "Flask": ["Flask quickstart", "Build a small REST API"],
  "Django": ["Django official tutorial", "Build a CRUD web app"],
  "Spring Boot": ["Spring Boot guides", "Build a REST service"],
  "Tailwind CSS": ["Tailwind docs", "Rebuild a UI using utility classes"],
  "REST API": ["REST design principles", "Build and document an API"],
  "Testing": ["Write unit tests for an existing project", "Learn testing patterns (AAA, mocks)"],
};

function getResourcesForSkill(skill: string): string[] {
  const key = Object.keys(SKILL_RESOURCES).find((k) => k.toLowerCase() === skill.toLowerCase());
  if (key) return SKILL_RESOURCES[key];
  return [`Study ${skill} fundamentals`, `Build a small project using ${skill}`];
}

function buildRoadmap(targetRole: string, missingSkills: string[], existingSkills: string[]): RoadmapStep[] {
  const steps: RoadmapStep[] = [];
  const priority = missingSkills.slice(0, 3);
  const secondary = missingSkills.slice(3, 6);
  const tertiary = missingSkills.slice(6);

  if (priority.length > 0) {
    steps.push({
      phase: "Phase 1 (Weeks 1-3)",
      title: "Close the highest-impact gaps",
      description: `Focus on the most important missing skills for ${targetRole}. These will have the biggest impact on your match score.`,
      skills: priority,
      resources: priority.flatMap((s) => getResourcesForSkill(s).slice(0, 1)),
    });
  }

  if (secondary.length > 0) {
    steps.push({
      phase: "Phase 2 (Weeks 4-6)",
      title: "Build supporting skills",
      description: "Expand your toolkit with supporting skills that strengthen your profile.",
      skills: secondary,
      resources: secondary.flatMap((s) => getResourcesForSkill(s).slice(0, 1)),
    });
  }

  if (tertiary.length > 0) {
    steps.push({
      phase: "Phase 3 (Weeks 7-10)",
      title: "Round out your profile",
      description: "Add remaining skills to become a well-rounded candidate.",
      skills: tertiary,
      resources: tertiary.flatMap((s) => getResourcesForSkill(s).slice(0, 1)),
    });
  }

  steps.push({
    phase: "Phase 4 (Ongoing)",
    title: "Apply skills in projects",
    description: `Build 1-2 portfolio projects that combine your existing strengths (${existingSkills.slice(0, 3).join(", ") || "your core skills"}) with your newly learned skills. Document outcomes and add them to your resume.`,
    skills: [...existingSkills.slice(0, 3), ...missingSkills.slice(0, 2)],
    resources: ["Create a GitHub repo with a clear README", "Add measurable outcomes to your resume bullets"],
  });

  steps.push({
    phase: "Phase 5 (Ongoing)",
    title: "Prepare and apply",
    description: "Tailor your resume for each role, practice interview questions, and track applications.",
    skills: ["Communication", "Problem Solving"],
    resources: ["Practice explaining your projects clearly", "Tailor resume keywords to each job description"],
  });

  return steps;
}

function resolveTargetRole(targetRole: string | null, jobTitle: string | null): { role: string; required: string[] } {
  const candidate = (targetRole || jobTitle || "").toLowerCase().trim();
  for (const [role, skills] of Object.entries(ROLE_SKILLS)) {
    if (candidate.includes(role) || role.includes(candidate)) {
      return { role: role.replace(/\b\w/g, (c) => c.toUpperCase()), required: skills };
    }
  }
  for (const [role, skills] of Object.entries(ROLE_SKILLS)) {
    const roleWords = role.split(" ");
    const hits = roleWords.filter((w) => candidate.includes(w)).length;
    if (hits >= 2) return { role: role.replace(/\b\w/g, (c) => c.toUpperCase()), required: skills };
  }
  return { role: targetRole || jobTitle || "Software Professional", required: ["Git", "SQL", "Testing", "Communication"] };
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
    const resumeSkills = [...new Set([...(parsed?.skills || []), ...(parsed?.softSkills || [])].map(normalizeSkill))];

    let targetRole = targetRoleParam;
    let requiredSkills: string[] = [];
    let jobTitle: string | null = null;

    if (jobId) {
      const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
      if (job) {
        jobTitle = job.title;
        targetRole = targetRole || job.title;
        requiredSkills = [...new Set([...(job.requiredSkills as string[] || []), ...(job.preferredSkills as string[] || [])].map(normalizeSkill))];
      }
    }

    if (requiredSkills.length === 0) {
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
      } else {
        const resolved = resolveTargetRole(targetRole, jobTitle);
        targetRole = resolved.role;
      }
    } else {
      const resolved = resolveTargetRole(targetRole, jobTitle);
      targetRole = resolved.role;
    }

    const resumeSkillLower = new Set(resumeSkills.map((s) => s.toLowerCase()));
    const existingSkills = requiredSkills.filter((s) => resumeSkillLower.has(s.toLowerCase()));
    const missingSkills = requiredSkills.filter((s) => !resumeSkillLower.has(s.toLowerCase()));

    const roadmap = buildRoadmap(targetRole, missingSkills, existingSkills);

    // Persist recommendation
    await db.insert(learningRecommendations).values({
      userId: user.id,
      resumeId,
      targetRole,
      existingSkills,
      missingSkills,
      roadmap,
    });

    return Response.json({
      targetRole,
      existingSkills,
      missingSkills,
      roadmap,
      summary: missingSkills.length === 0
        ? `You're well-aligned for ${targetRole}. Focus on building proof of impact through projects.`
        : `To target ${targetRole}, prioritize learning: ${missingSkills.slice(0, 4).join(", ")}.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
