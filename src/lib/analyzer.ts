import type { ParsedResume, AnalysisBreakdown, ScoreComponent } from "@/db/schema";
import { RESUME_WEIGHTS, ATS_READINESS_WEIGHTS } from "./scoring-config";
import { clamp } from "./utils";

export type ResumeAnalysisResult = {
  overallScore: number;
  atsScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  formattingScore: number;
  keywordScore: number;
  breakdown: AnalysisBreakdown;
  suggestions: string[];
};

function makeComponent(
  score: number,
  weight: number,
  details: string,
  evidence: string[] = [],
  issues: string[] = []
): ScoreComponent {
  const s = clamp(Math.round(score), 0, 100);
  return {
    score: s,
    maxScore: 100,
    weight,
    weighted: Math.round(s * weight * 100) / 100,
    details,
    evidence,
    issues,
  };
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function hasActionVerbs(text: string): boolean {
  const verbs = ["built", "developed", "created", "designed", "implemented", "led", "managed", "improved", "optimized", "reduced", "increased", "delivered", "automated", "analyzed", "launched", "deployed", "integrated", "collaborated", "mentored", "architected", "engineered", "resolved", "streamlined", "owned", "drove"];
  const lower = text.toLowerCase();
  return verbs.some((v) => new RegExp(`\\b${v}\\b`).test(lower));
}

function detectQuantifiedAchievements(text: string): number {
  const matches = text.match(/\b\d+(?:\.\d+)?%|\$\d+|\b\d+\+?\s*(?:users|customers|clients|projects|teams|members|engineers|records|requests|ms|seconds|minutes|hours|days|weeks|months|years)\b/gi);
  return matches ? matches.length : 0;
}

export function analyzeResume(parsed: ParsedResume, rawText: string): ResumeAnalysisResult {
  const suggestions: string[] = [];
  const text = rawText || "";
  const lower = text.toLowerCase();
  const wordCount = countWords(text);

  // --- Contact ---
  const contactFound = {
    name: !!parsed.fullName,
    email: !!parsed.email,
    phone: !!parsed.phone,
    location: !!parsed.location,
    links: parsed.links.length > 0,
  };
  const contactCount = Object.values(contactFound).filter(Boolean).length;
  let contactScore = (contactCount / 5) * 100;
  const contactIssues: string[] = [];
  const contactEvidence: string[] = [];
  if (parsed.fullName) contactEvidence.push(`Name detected: ${parsed.fullName}`);
  else contactIssues.push("Name not detected. Add your full name at the top of the resume.");
  if (parsed.email) contactEvidence.push(`Email detected: ${parsed.email}`);
  else contactIssues.push("Email address missing.");
  if (parsed.phone) contactEvidence.push(`Phone detected: ${parsed.phone}`);
  else contactIssues.push("Phone number missing.");
  if (parsed.location) contactEvidence.push(`Location detected: ${parsed.location}`);
  else contactIssues.push("Location not detected. Adding city/state helps recruiters.");
  if (parsed.links.length > 0) contactEvidence.push(`Links detected: ${parsed.links.slice(0, 3).join(", ")}`);
  else contactIssues.push("No professional links (LinkedIn/GitHub/portfolio) found.");
  if (!parsed.email || !parsed.phone) suggestions.push("Add complete contact information (email and phone) so recruiters can reach you easily.");
  if (parsed.links.length === 0) suggestions.push("Include a LinkedIn profile or GitHub/portfolio link to strengthen your professional presence.");

  // --- Summary ---
  let summaryScore = 0;
  const summaryIssues: string[] = [];
  const summaryEvidence: string[] = [];
  if (parsed.summary) {
    const len = parsed.summary.length;
    summaryEvidence.push(`Summary found (${countWords(parsed.summary)} words).`);
    if (len >= 40 && len <= 600) summaryScore = 90;
    else if (len < 40) { summaryScore = 50; summaryIssues.push("Summary is too short. Aim for 2-4 sentences."); }
    else { summaryScore = 70; summaryIssues.push("Summary is a bit long. Keep it concise (2-4 sentences)."); }
    if (hasActionVerbs(parsed.summary)) { summaryScore = Math.min(100, summaryScore + 5); summaryEvidence.push("Contains action-oriented language."); }
    if (/\b(years?|experienced|speciali[sz]e|passionate|focused|proven)\b/i.test(parsed.summary)) {
      summaryEvidence.push("Includes experience/positioning language.");
    }
  } else {
    summaryScore = 10;
    summaryIssues.push("No professional summary/objective detected.");
    suggestions.push("Add a 2-4 sentence professional summary highlighting your role, key skills, and impact.");
  }

  // --- Skills ---
  const techCount = parsed.skills.length;
  const softCount = parsed.softSkills.length;
  let skillsScore = 0;
  const skillsIssues: string[] = [];
  const skillsEvidence: string[] = [];
  if (techCount === 0) {
    skillsScore = 10;
    skillsIssues.push("No technical skills detected.");
    suggestions.push("Add a dedicated Skills section listing your technical tools, languages, and frameworks.");
  } else {
    skillsScore = Math.min(100, 30 + techCount * 5);
    skillsEvidence.push(`${techCount} technical skills detected.`);
    if (techCount < 5) { skillsIssues.push("Only a few technical skills detected. List more relevant tools and technologies."); suggestions.push("Expand your technical skills section with relevant languages, frameworks, and tools."); }
    else if (techCount >= 10) skillsEvidence.push("Strong technical skill coverage.");
  }
  if (softCount > 0) {
    skillsScore = Math.min(100, skillsScore + Math.min(10, softCount * 2));
    skillsEvidence.push(`${softCount} soft skills detected.`);
  } else {
    skillsIssues.push("No soft skills detected.");
  }
  // Bonus for categorized skills section
  if (sectionsHas(skillsEvidence, "technical") || parsed.skills.length > 0) {
    // already counted
  }

  // --- Experience ---
  const expCount = parsed.experience.length;
  let experienceScore = 0;
  const expIssues: string[] = [];
  const expEvidence: string[] = [];
  if (expCount === 0) {
    experienceScore = 15;
    expIssues.push("No work experience entries detected.");
    suggestions.push("Add work experience with role, company, dates, and bullet points describing impact.");
  } else {
    experienceScore = Math.min(70, 35 + expCount * 15);
    expEvidence.push(`${expCount} experience entr${expCount === 1 ? "y" : "ies"} detected.`);
    const bullets = parsed.experience.flatMap((e) => e.bullets);
    if (bullets.length >= 3) { experienceScore += 10; expEvidence.push(`${bullets.length} bullet points describing responsibilities/impact.`); }
    else { expIssues.push("Add more bullet points under each role to describe your impact."); suggestions.push("Use 3-5 bullet points per role describing what you did and the outcome."); }
    const hasDates = parsed.experience.filter((e) => e.duration && e.duration !== "Not specified").length;
    if (hasDates >= Math.ceil(expCount / 2)) { experienceScore += 10; expEvidence.push("Dates/durations present for experience entries."); }
    else { expIssues.push("Some experience entries are missing dates."); }
    const quantified = detectQuantifiedAchievements(bullets.join(" "));
    if (quantified > 0) { experienceScore += Math.min(10, quantified * 3); expEvidence.push(`${quantified} quantified achievement(s) found (numbers/percentages/metrics).`); }
    else { expIssues.push("No quantified achievements found. Add metrics (%, numbers, scale)."); suggestions.push("Quantify achievements with metrics (e.g., 'Improved API response time by 30%')."); }
    if (bullets.some((b) => hasActionVerbs(b))) { expEvidence.push("Action verbs used in experience bullets."); }
    else { expIssues.push("Use strong action verbs (built, led, improved, automated, etc.)."); }
    experienceScore = clamp(experienceScore, 0, 100);
  }

  // --- Education ---
  const eduCount = parsed.education.length;
  let educationScore = 0;
  const eduIssues: string[] = [];
  const eduEvidence: string[] = [];
  if (eduCount === 0) {
    educationScore = 20;
    eduIssues.push("No education entries detected.");
    suggestions.push("Add your education details (degree, institution, year).");
  } else {
    educationScore = 60;
    eduEvidence.push(`${eduCount} education entr${eduCount === 1 ? "y" : "ies"} detected.`);
    const hasDegree = parsed.education.some((e) => e.degree && e.degree !== "Not specified");
    const hasInst = parsed.education.some((e) => e.institution && e.institution !== "Not specified");
    const hasYear = parsed.education.some((e) => e.year && e.year !== "Not specified");
    if (hasDegree) { educationScore += 15; expEvidence.push("Degree information present."); }
    else eduIssues.push("Degree name is unclear in education entry.");
    if (hasInst) { educationScore += 15; eduEvidence.push("Institution information present."); }
    if (hasYear) { educationScore += 10; eduEvidence.push("Graduation year/date present."); }
    else eduIssues.push("Education dates missing.");
    educationScore = clamp(educationScore, 0, 100);
  }

  // --- Projects ---
  const projCount = parsed.projects.length;
  let projectsScore = 0;
  const projIssues: string[] = [];
  const projEvidence: string[] = [];
  if (projCount === 0) {
    projectsScore = 25;
    projIssues.push("No projects detected.");
    suggestions.push("Add 2-3 relevant projects with descriptions and technologies used.");
  } else {
    projectsScore = Math.min(100, 45 + projCount * 15);
    projEvidence.push(`${projCount} project(s) detected.`);
    const withDesc = parsed.projects.filter((p) => p.description && p.description.length > 20).length;
    if (withDesc > 0) { projectsScore = Math.min(100, projectsScore + 10); projEvidence.push(`${withDesc} project(s) have descriptions.`); }
    else { projIssues.push("Project descriptions are thin. Explain what you built and the outcome."); }
    const withTech = parsed.projects.filter((p) => p.technologies.length > 0).length;
    if (withTech > 0) { projEvidence.push(`${withTech} project(s) list technologies.`); }
    else { projIssues.push("List technologies used in each project."); }
  }

  // --- Certifications ---
  const certCount = parsed.certifications.length;
  let certScore = 0;
  const certIssues: string[] = [];
  const certEvidence: string[] = [];
  if (certCount === 0) {
    certScore = 40; // not mandatory
    certIssues.push("No certifications detected (optional but helpful).");
  } else {
    certScore = Math.min(100, 60 + certCount * 15);
    certEvidence.push(`${certCount} certification(s) detected.`);
  }

  // --- Formatting / Readability ---
  let formattingScore = 50;
  const fmtIssues: string[] = [];
  const fmtEvidence: string[] = [];
  const fmtChecks: Record<string, boolean> = {
    hasReasonableLength: wordCount >= 200 && wordCount <= 1200,
    hasSections: Object.keys(parsed.rawSections).length >= 3,
    hasBullets: /[•\-\*]\s+\w/.test(text) || /\n-\s+/.test(text),
    hasContactInfo: !!(parsed.email || parsed.phone),
    notTooShort: wordCount >= 150,
    notTooLong: wordCount <= 1500,
    hasConsistentStructure: Object.keys(parsed.rawSections).length >= 2,
  };

  if (fmtChecks.hasReasonableLength) { formattingScore += 15; fmtEvidence.push(`Word count is in a good range (${wordCount} words).`); }
  else if (wordCount < 200) { formattingScore -= 10; fmtIssues.push(`Resume is short (${wordCount} words). Add more detail.`); suggestions.push("Expand your resume with more detail about experience, projects, and skills (aim for 300-800 words)."); }
  else { fmtIssues.push(`Resume is long (${wordCount} words). Consider tightening to 1-2 pages.`); }

  if (fmtChecks.hasSections) { formattingScore += 15; fmtEvidence.push(`${Object.keys(parsed.rawSections).length} sections detected.`); }
  else { fmtIssues.push("Few clear sections detected. Use standard headings (Experience, Education, Skills, Projects)."); suggestions.push("Organize your resume with clear section headings: Summary, Skills, Experience, Education, Projects."); }

  if (fmtChecks.hasBullets) { formattingScore += 10; fmtEvidence.push("Bullet points detected."); }
  else { fmtIssues.push("No bullet points detected. Use bullets for readability."); }

  if (fmtChecks.hasContactInfo) { formattingScore += 10; fmtEvidence.push("Contact information present."); }
  formattingScore = clamp(formattingScore, 0, 100);

  // --- Keywords / ATS relevance ---
  const allKeywords = [...parsed.skills, ...parsed.softSkills, ...parsed.projects.flatMap((p) => p.technologies)];
  const uniqueKeywords = [...new Set(allKeywords.map((k) => k.toLowerCase()))];
  let keywordScore = 0;
  const kwIssues: string[] = [];
  const kwEvidence: string[] = [];
  if (uniqueKeywords.length === 0) {
    keywordScore = 15;
    kwIssues.push("Very few role-relevant keywords detected.");
    suggestions.push("Include role-specific keywords (tools, frameworks, methodologies) that match your target jobs.");
  } else {
    keywordScore = Math.min(100, 25 + uniqueKeywords.length * 4);
    kwEvidence.push(`${uniqueKeywords.length} unique keywords/skills identified.`);
    if (uniqueKeywords.length < 8) { kwIssues.push("Keyword coverage is limited. Add more relevant technical keywords."); }
  }
  // Check for common ATS-friendly terms
  const hasActionVerbsInText = hasActionVerbs(text);
  if (hasActionVerbsInText) { keywordScore = Math.min(100, keywordScore + 5); kwEvidence.push("Action verbs present."); }
  else { kwIssues.push("Add action verbs to improve ATS keyword relevance."); }

  // --- ATS Readiness (separate score) ---
  const parseability = wordCount > 50 ? 90 : 30;
  const contactCompleteness = contactScore;
  const sectionCompleteness = Math.min(100, (Object.keys(parsed.rawSections).filter((k) => k !== "header").length / 6) * 100);
  const keywordDensity = keywordScore;
  const formattingQuality = formattingScore;
  const lengthAndStructure = fmtChecks.hasReasonableLength ? 90 : wordCount < 150 ? 40 : 65;

  const atsScore = Math.round(
    parseability * ATS_READINESS_WEIGHTS.parseability +
    contactCompleteness * ATS_READINESS_WEIGHTS.contactCompleteness +
    sectionCompleteness * ATS_READINESS_WEIGHTS.sectionCompleteness +
    keywordDensity * ATS_READINESS_WEIGHTS.keywordDensity +
    formattingQuality * ATS_READINESS_WEIGHTS.formattingQuality +
    lengthAndStructure * ATS_READINESS_WEIGHTS.lengthAndStructure
  );

  const atsNotes: string[] = [];
  if (parseability >= 80) atsNotes.push("Resume text was successfully extracted and is parseable.");
  else atsNotes.push("Resume text extraction yielded limited content; use a clean, text-based PDF/DOCX.");
  if (sectionCompleteness < 60) atsNotes.push("Some standard sections are missing, which can reduce ATS parsing accuracy.");
  if (contactCompleteness < 80) atsNotes.push("Incomplete contact information may hurt recruiter follow-up.");
  if (keywordDensity < 50) atsNotes.push("Low keyword density may reduce match rate for automated screening.");
  atsNotes.push("This is an ATS-readiness estimate based on resume structure and content heuristics, not a score from a real third-party ATS system.");

  // --- Overall ---
  const overallScore = Math.round(
    contactScore * RESUME_WEIGHTS.contact +
    summaryScore * RESUME_WEIGHTS.summary +
    skillsScore * RESUME_WEIGHTS.skills +
    experienceScore * RESUME_WEIGHTS.experience +
    educationScore * RESUME_WEIGHTS.education +
    projectsScore * RESUME_WEIGHTS.projects +
    certScore * RESUME_WEIGHTS.certifications +
    formattingScore * RESUME_WEIGHTS.formatting +
    keywordScore * RESUME_WEIGHTS.keywords
  );

  // De-duplicate suggestions and cap
  const uniqueSuggestions = [...new Set(suggestions)].slice(0, 10);

  const breakdown: AnalysisBreakdown = {
    contact: { ...makeComponent(contactScore, RESUME_WEIGHTS.contact, "Checks whether key contact details are present.", contactEvidence, contactIssues), found: contactFound },
    summary: makeComponent(summaryScore, RESUME_WEIGHTS.summary, "Evaluates the presence and quality of a professional summary.", summaryEvidence, summaryIssues),
    skills: { ...makeComponent(skillsScore, RESUME_WEIGHTS.skills, "Measures breadth and relevance of detected skills.", skillsEvidence, skillsIssues), detected: [...parsed.skills, ...parsed.softSkills], technical: parsed.skills, soft: parsed.softSkills },
    experience: { ...makeComponent(experienceScore, RESUME_WEIGHTS.experience, "Evaluates work experience depth, clarity, and impact.", expEvidence, expIssues), count: expCount },
    education: { ...makeComponent(educationScore, RESUME_WEIGHTS.education, "Checks education completeness and clarity.", eduEvidence, eduIssues), count: eduCount },
    projects: { ...makeComponent(projectsScore, RESUME_WEIGHTS.projects, "Evaluates project evidence and technical application.", projEvidence, projIssues), count: projCount },
    certifications: { ...makeComponent(certScore, RESUME_WEIGHTS.certifications, "Checks for certifications (optional but valuable).", certEvidence, certIssues), count: certCount },
    formatting: { ...makeComponent(formattingScore, RESUME_WEIGHTS.formatting, "Assesses structure, length, and readability for ATS parsing.", fmtEvidence, fmtIssues), checks: fmtChecks },
    keywords: { ...makeComponent(keywordScore, RESUME_WEIGHTS.keywords, "Measures role-relevant keyword coverage.", kwEvidence, kwIssues), topKeywords: uniqueKeywords.slice(0, 20) },
    atsReadiness: {
      score: clamp(atsScore, 0, 100),
      notes: atsNotes,
    },
  };

  return {
    overallScore: clamp(overallScore, 0, 100),
    atsScore: clamp(atsScore, 0, 100),
    skillsScore: clamp(Math.round(skillsScore), 0, 100),
    experienceScore: clamp(Math.round(experienceScore), 0, 100),
    educationScore: clamp(Math.round(educationScore), 0, 100),
    formattingScore: clamp(Math.round(formattingScore), 0, 100),
    keywordScore: clamp(Math.round(keywordScore), 0, 100),
    breakdown,
    suggestions: uniqueSuggestions,
  };
}

function sectionsHas(arr: string[], needle: string): boolean {
  return arr.some((s) => s.toLowerCase().includes(needle.toLowerCase()));
}
