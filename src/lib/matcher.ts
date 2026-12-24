import type { ParsedResume, MatchBreakdown, ScoreComponent } from "@/db/schema";
import { MATCH_WEIGHTS } from "./scoring-config";
import { extractSkillsFromText, normalizeSkill, skillsMatch, findSkillMatch } from "./skills";
import { clamp } from "./utils";

export type JobInput = {
  id?: string;
  title: string;
  company?: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities?: string[];
  keywords?: string[];
  educationRequirement?: string | null;
  experienceLevel?: string | null;
};

export type MatchResult = {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: string[];
  relevantExperience: string[];
  skillGapPercent: number;
  recommendations: string[];
  breakdown: MatchBreakdown;
  semanticSimilarity: number;
  tfidfSimilarity: number;
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

const STOP_WORDS = new Set([
  "the","a","an","and","or","but","in","on","at","to","for","of","with","by","is","are","was","were","be","been","being","have","has","had","do","does","did","will","would","could","should","may","might","must","shall","can","need","dare","ought","used","it","its","this","that","these","those","i","you","he","she","we","they","me","him","her","us","them","my","your","his","our","their","mine","yours","ours","theirs","what","which","who","whom","how","when","where","why","all","each","every","both","few","more","most","other","some","such","no","nor","not","only","own","same","so","than","too","very","just","because","as","until","while","about","against","between","through","during","before","after","above","below","from","up","down","out","off","over","under","again","further","then","once","here","there","any","if","into","also","etc","able","work","working","role","job","position","candidate","looking","required","requirements","responsibilities","including","ability","strong","good","excellent","knowledge","experience","years","year","team","using","use"
]);

function termFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
  const total = tokens.length || 1;
  for (const [k, v] of tf) tf.set(k, v / total);
  return tf;
}

function buildIdf(docs: string[][]): Map<string, number> {
  const df = new Map<string, number>();
  const n = docs.length;
  for (const doc of docs) {
    const seen = new Set(doc);
    for (const t of seen) df.set(t, (df.get(t) || 0) + 1);
  }
  const idf = new Map<string, number>();
  for (const [t, d] of df) {
    idf.set(t, Math.log((n + 1) / (d + 1)) + 1);
  }
  return idf;
}

function tfidfVector(tokens: string[], idf: Map<string, number>): Map<string, number> {
  const tf = termFrequency(tokens);
  const vec = new Map<string, number>();
  for (const [t, tfv] of tf) {
    vec.set(t, tfv * (idf.get(t) || 1));
  }
  return vec;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of a) {
    normA += v * v;
    const bv = b.get(k);
    if (bv !== undefined) dot += v * bv;
  }
  for (const v of b.values()) normB += v * v;
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function jaccardSimilarity(a: string[], b: string[]): number {
  const sa = new Set(a);
  const sb = new Set(b);
  let inter = 0;
  for (const x of sa) if (sb.has(x)) inter++;
  const union = new Set([...sa, ...sb]).size;
  return union === 0 ? 0 : inter / union;
}

function makeComponent(score: number, weight: number, details: string, evidence: string[] = [], issues: string[] = []): ScoreComponent {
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

function extractJobKeywords(job: JobInput): string[] {
  const fromText = extractSkillsFromText(job.description).all;
  const combined = [
    ...job.requiredSkills,
    ...job.preferredSkills,
    ...(job.keywords || []),
    ...(job.responsibilities || []),
    ...fromText,
  ].map((s) => normalizeSkill(s));
  return [...new Set(combined.filter(Boolean))];
}

function getResumeSkillSet(parsed: ParsedResume): string[] {
  const combined = [
    ...parsed.skills,
    ...parsed.softSkills,
    ...parsed.projects.flatMap((p) => p.technologies),
    ...extractSkillsFromText([parsed.summary || "", ...parsed.experience.flatMap((e) => [e.title, ...e.bullets])].join(" ")).all,
  ].map((s) => normalizeSkill(s));
  return [...new Set(combined.filter(Boolean))];
}

function getResumeText(parsed: ParsedResume): string {
  return [
    parsed.summary || "",
    parsed.skills.join(" "),
    parsed.softSkills.join(" "),
    ...parsed.experience.map((e) => `${e.title} ${e.company} ${e.bullets.join(" ")}`),
    ...parsed.projects.map((p) => `${p.name} ${p.description} ${p.technologies.join(" ")}`),
    ...parsed.education.map((e) => `${e.degree} ${e.institution}`),
    ...parsed.certifications,
  ].join(" ");
}

function matchSkillList(required: string[], resumeSkills: string[]): { matched: string[]; missing: string[]; partial: string[] } {
  const matched: string[] = [];
  const missing: string[] = [];
  const partial: string[] = [];
  const seen = new Set<string>();

  for (const req of required) {
    const normReq = normalizeSkill(req);
    const key = normReq.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const exact = resumeSkills.find((rs) => skillsMatch(rs, req));
    if (exact) {
      matched.push(normReq);
      continue;
    }
    const partialMatch = findSkillMatch(req, resumeSkills);
    if (partialMatch) {
      partial.push(`${normReq} (related: ${normalizeSkill(partialMatch)})`);
      continue;
    }
    missing.push(normReq);
  }
  return { matched, missing, partial };
}

function scoreExperienceMatch(parsed: ParsedResume, job: JobInput): { score: number; evidence: string[]; issues: string[]; relevant: string[] } {
  const evidence: string[] = [];
  const issues: string[] = [];
  const relevant: string[] = [];
  const expCount = parsed.experience.length;
  const totalBullets = parsed.experience.flatMap((e) => e.bullets).length;

  let score = 0;
  if (expCount === 0) {
    score = 15;
    issues.push("No work experience detected on the resume.");
  } else {
    score = 40;
    evidence.push(`${expCount} experience entr${expCount === 1 ? "y" : "ies"} found.`);
    if (totalBullets >= 3) { score += 15; evidence.push("Experience includes descriptive bullet points."); }

    // Relevance: compare job title/keywords to experience titles and bullets
    const jobTokens = tokenize(`${job.title} ${job.description} ${(job.responsibilities || []).join(" ")}`);
    const jobTokenSet = new Set(jobTokens);
    for (const exp of parsed.experience) {
      const expTokens = tokenize(`${exp.title} ${exp.bullets.join(" ")}`);
      const overlap = expTokens.filter((t) => jobTokenSet.has(t)).length;
      const ratio = expTokens.length > 0 ? overlap / Math.min(expTokens.length, 30) : 0;
      if (overlap >= 3 || ratio > 0.15) {
        relevant.push(`${exp.title}${exp.company && exp.company !== "Not specified" ? " at " + exp.company : ""}`);
      }
    }
    if (relevant.length > 0) {
      score += Math.min(30, relevant.length * 15);
      evidence.push(`${relevant.length} experience entr${relevant.length === 1 ? "y is" : "ies are"} relevant to the job.`);
    } else {
      issues.push("Experience entries do not clearly align with the job description keywords.");
    }

    // Experience level heuristic
    const level = (job.experienceLevel || "").toLowerCase();
    if (level === "entry") {
      score += 10;
      evidence.push("Entry-level role: experience requirement is flexible.");
    } else if (level === "senior" || level === "lead") {
      if (expCount >= 2 && totalBullets >= 4) { score += 5; evidence.push("Resume shows multiple experience entries for a senior role."); }
      else { issues.push("Senior/lead role may expect deeper demonstrated experience."); score -= 5; }
    } else {
      if (expCount >= 1) score += 5;
    }
  }

  return { score: clamp(score, 0, 100), evidence, issues, relevant: [...new Set(relevant)].slice(0, 5) };
}

function scoreEducationMatch(parsed: ParsedResume, job: JobInput): { score: number; evidence: string[]; issues: string[] } {
  const evidence: string[] = [];
  const issues: string[] = [];
  let score = 50; // neutral default

  if (parsed.education.length === 0) {
    score = 30;
    issues.push("No education detected on resume.");
  } else {
    score = 70;
    evidence.push(`${parsed.education.length} education entr${parsed.education.length === 1 ? "y" : "ies"} found.`);
    const hasDegree = parsed.education.some((e) => e.degree && e.degree !== "Not specified");
    if (hasDegree) { score += 15; evidence.push("Degree information is present."); }
  }

  const req = (job.educationRequirement || "").toLowerCase();
  if (req) {
    const eduText = parsed.education.map((e) => `${e.degree} ${e.details}`).join(" ").toLowerCase();
    const reqTokens = tokenize(req);
    const matched = reqTokens.filter((t) => eduText.includes(t));
    if (matched.length > 0 || reqTokens.length === 0) {
      score = Math.max(score, 75);
      evidence.push(`Education requirement "${job.educationRequirement}" appears partially/fully satisfied.`);
    } else if (parsed.education.length > 0) {
      score = Math.min(score, 65);
      issues.push(`Job prefers "${job.educationRequirement}"; resume education may not be an exact match.`);
    } else {
      score = 25;
      issues.push(`Job prefers "${job.educationRequirement}" but no education was detected.`);
    }
  }

  // CS/IT relevance heuristic for tech roles
  const techRole = /developer|engineer|programmer|data|software|ml|ai|cloud|devops/i.test(job.title);
  const csEdu = parsed.education.some((e) => /computer|software|information technology|data science|engineering|b\.?tech|m\.?tech|bca|mca|b\.?e/i.test(`${e.degree} ${e.details}`));
  if (techRole && csEdu) {
    score = Math.min(100, score + 10);
    evidence.push("Education appears relevant to a technical role.");
  }

  return { score: clamp(score, 0, 100), evidence, issues };
}

export function matchResumeToJob(parsed: ParsedResume, rawResumeText: string, job: JobInput): MatchResult {
  const resumeSkills = getResumeSkillSet(parsed);
  const resumeText = getResumeText(parsed) + " " + rawResumeText.slice(0, 5000);

  // --- Required skills (35%) ---
  const required = [...new Set((job.requiredSkills || []).map(normalizeSkill).filter(Boolean))];
  const reqMatch = matchSkillList(required, resumeSkills);
  let requiredScore = 100;
  if (required.length === 0) {
    // fall back to extracting from description
    const extracted = extractSkillsFromText(job.description).all;
    if (extracted.length > 0) {
      const fallback = matchSkillList(extracted.slice(0, 12), resumeSkills);
      const total = extracted.slice(0, 12).length;
      const got = fallback.matched.length + fallback.partial.length * 0.5;
      requiredScore = total === 0 ? 60 : (got / total) * 100;
      // fold into reqMatch for reporting
      reqMatch.matched.push(...fallback.matched.filter((m) => !reqMatch.matched.includes(m)));
      reqMatch.missing.push(...fallback.missing.filter((m) => !reqMatch.missing.includes(m)));
      reqMatch.partial.push(...fallback.partial.filter((m) => !reqMatch.partial.includes(m)));
    } else {
      requiredScore = 60; // neutral when job has no explicit skills
    }
  } else {
    const got = reqMatch.matched.length + reqMatch.partial.length * 0.5;
    requiredScore = (got / required.length) * 100;
  }
  const reqEvidence: string[] = [];
  const reqIssues: string[] = [];
  if (reqMatch.matched.length > 0) reqEvidence.push(`Matched required skills: ${reqMatch.matched.join(", ")}.`);
  if (reqMatch.partial.length > 0) reqEvidence.push(`Partially related: ${reqMatch.partial.join(", ")}.`);
  if (reqMatch.missing.length > 0) reqIssues.push(`Missing required skills: ${reqMatch.missing.join(", ")}.`);

  // --- Preferred skills (15%) ---
  const preferred = [...new Set((job.preferredSkills || []).map(normalizeSkill).filter(Boolean))];
  const prefMatch = matchSkillList(preferred, resumeSkills);
  let preferredScore = 100;
  if (preferred.length === 0) {
    preferredScore = 70; // neutral
  } else {
    const got = prefMatch.matched.length + prefMatch.partial.length * 0.5;
    preferredScore = (got / preferred.length) * 100;
  }
  const prefEvidence: string[] = [];
  const prefIssues: string[] = [];
  if (prefMatch.matched.length > 0) prefEvidence.push(`Matched preferred skills: ${prefMatch.matched.join(", ")}.`);
  if (prefMatch.missing.length > 0) prefIssues.push(`Missing preferred skills: ${prefMatch.missing.join(", ")}.`);

  // --- Experience relevance (20%) ---
  const exp = scoreExperienceMatch(parsed, job);

  // --- Education relevance (10%) ---
  const edu = scoreEducationMatch(parsed, job);

  // --- Keywords / TF-IDF similarity (10%) ---
  const jobKeywords = extractJobKeywords(job);
  const resumeTokens = tokenize(resumeText);
  const jobTokens = tokenize([job.title, job.description, ...jobKeywords, ...(job.responsibilities || [])].join(" "));
  const idf = buildIdf([resumeTokens, jobTokens]);
  const resumeVec = tfidfVector(resumeTokens, idf);
  const jobVec = tfidfVector(jobTokens, idf);
  const tfidfSim = cosineSimilarity(resumeVec, jobVec); // 0..1

  // Semantic-ish similarity: jaccard on normalized tokens + skill overlap boost
  const jaccard = jaccardSimilarity(resumeTokens, jobTokens);
  const semanticSim = clamp((tfidfSim * 0.7 + jaccard * 0.3) * 1.2, 0, 1); // gentle boost, capped

  // keyword coverage
  const jobKeywordNorm = [...new Set(jobKeywords.map((k) => k.toLowerCase()))];
  const resumeSkillLower = new Set(resumeSkills.map((s) => s.toLowerCase()));
  const matchedKeywords = jobKeywordNorm.filter((k) => resumeSkillLower.has(k) || resumeTokens.includes(k));
  const missingKeywords = jobKeywordNorm.filter((k) => !matchedKeywords.includes(k));
  const keywordCoverage = jobKeywordNorm.length === 0 ? 0.6 : matchedKeywords.length / jobKeywordNorm.length;
  const keywordScore = clamp((keywordCoverage * 0.7 + tfidfSim * 0.3) * 100, 0, 100);
  const kwEvidence: string[] = [];
  const kwIssues: string[] = [];
  kwEvidence.push(`TF-IDF cosine similarity: ${(tfidfSim * 100).toFixed(1)}%.`);
  kwEvidence.push(`Semantic overlap score (token + synonym-aware): ${(semanticSim * 100).toFixed(1)}%.`);
  if (matchedKeywords.length > 0) kwEvidence.push(`Matched keywords: ${matchedKeywords.slice(0, 10).join(", ")}${matchedKeywords.length > 10 ? "…" : ""}.`);
  if (missingKeywords.length > 0) kwIssues.push(`Missing keywords: ${missingKeywords.slice(0, 10).join(", ")}${missingKeywords.length > 10 ? "…" : ""}.`);

  // --- Formatting/structure (10%) ---
  // reuse a simple heuristic: resume has sections, contact, reasonable length
  let formattingScore = 50;
  const fmtEvidence: string[] = [];
  const fmtIssues: string[] = [];
  const wordCount = rawResumeText.trim().split(/\s+/).length;
  if (wordCount >= 200 && wordCount <= 1200) { formattingScore += 20; fmtEvidence.push(`Resume length is ATS-friendly (${wordCount} words).`); }
  else if (wordCount < 200) { fmtIssues.push("Resume is short; add more detail for stronger matching."); }
  else { fmtIssues.push("Resume is long; consider tightening."); }
  if (parsed.email && parsed.phone) { formattingScore += 10; fmtEvidence.push("Contact info present."); }
  if (Object.keys(parsed.rawSections).length >= 3) { formattingScore += 15; fmtEvidence.push("Clear section structure detected."); }
  else { fmtIssues.push("Resume sections are not clearly detected."); }
  if (/[•\-\*]\s+\w/.test(rawResumeText)) { formattingScore += 5; fmtEvidence.push("Bullet points detected."); }
  formattingScore = clamp(formattingScore, 0, 100);

  // --- Weighted total ---
  const total =
    requiredScore * MATCH_WEIGHTS.requiredSkills +
    preferredScore * MATCH_WEIGHTS.preferredSkills +
    exp.score * MATCH_WEIGHTS.experience +
    edu.score * MATCH_WEIGHTS.education +
    keywordScore * MATCH_WEIGHTS.keywords +
    formattingScore * MATCH_WEIGHTS.formatting;

  const matchScore = clamp(Math.round(total), 0, 100);

  const allMatched = [...new Set([...reqMatch.matched, ...prefMatch.matched])];
  const allMissing = [...new Set([...reqMatch.missing, ...prefMatch.missing.filter((s) => !reqMatch.matched.includes(s))])];
  const allPartial = [...new Set([...reqMatch.partial, ...prefMatch.partial])];

  const totalSkillsConsidered = allMatched.length + allMissing.length + allPartial.length;
  const skillGapPercent = totalSkillsConsidered === 0 ? 0 : Math.round((allMissing.length / totalSkillsConsidered) * 100);

  // --- Recommendations ---
  const recommendations: string[] = [];
  if (allMissing.length > 0) {
    recommendations.push(`Add or strengthen evidence for missing skills: ${allMissing.slice(0, 6).join(", ")}${allMissing.length > 6 ? "…" : ""}.`);
  }
  if (allPartial.length > 0) {
    recommendations.push(`You have related experience for ${allPartial.slice(0, 3).join(", ")}. Make these explicit in your skills and bullets.`);
  }
  if (exp.relevant.length === 0) {
    recommendations.push("Tailor your experience bullets to mirror the responsibilities and keywords in this job description.");
  } else {
    recommendations.push(`Highlight relevant experience: ${exp.relevant.slice(0, 2).join(", ")}.`);
  }
  if (keywordScore < 60) {
    recommendations.push("Incorporate more job-specific keywords naturally into your summary, skills, and experience sections.");
  }
  if (parsed.summary === null) {
    recommendations.push("Add a professional summary that mentions the target role and your top matching skills.");
  }
  if (matchScore >= 80) {
    recommendations.push("Strong match. Customize your summary and top bullets to mirror this role's language before applying.");
  } else if (matchScore >= 60) {
    recommendations.push("Decent match. Focus on closing the top missing skills and adding measurable impact.");
  } else {
    recommendations.push("This role is a stretch right now. Consider building the missing skills through projects before applying.");
  }

  const breakdown: MatchBreakdown = {
    requiredSkills: {
      ...makeComponent(requiredScore, MATCH_WEIGHTS.requiredSkills, "Match against required skills from the job description.", reqEvidence, reqIssues),
      matched: reqMatch.matched,
      missing: reqMatch.missing,
      total: required.length || reqMatch.matched.length + reqMatch.missing.length + reqMatch.partial.length,
    },
    preferredSkills: {
      ...makeComponent(preferredScore, MATCH_WEIGHTS.preferredSkills, "Match against preferred/nice-to-have skills.", prefEvidence, prefIssues),
      matched: prefMatch.matched,
      missing: prefMatch.missing,
      total: preferred.length,
    },
    experience: makeComponent(exp.score, MATCH_WEIGHTS.experience, "Relevance of your work experience to the role.", exp.evidence, exp.issues),
    education: makeComponent(edu.score, MATCH_WEIGHTS.education, "Education alignment with the role requirements.", edu.evidence, edu.issues),
    keywords: {
      ...makeComponent(keywordScore, MATCH_WEIGHTS.keywords, "TF-IDF cosine similarity and keyword coverage between resume and job description.", kwEvidence, kwIssues),
      matched: matchedKeywords.slice(0, 20),
      missing: missingKeywords.slice(0, 20),
    },
    formatting: makeComponent(formattingScore, MATCH_WEIGHTS.formatting, "Resume structure and ATS-friendly formatting.", fmtEvidence, fmtIssues),
    overallFormula: `Overall = (Required Skills × ${(MATCH_WEIGHTS.requiredSkills * 100).toFixed(0)}%) + (Preferred Skills × ${(MATCH_WEIGHTS.preferredSkills * 100).toFixed(0)}%) + (Experience × ${(MATCH_WEIGHTS.experience * 100).toFixed(0)}%) + (Education × ${(MATCH_WEIGHTS.education * 100).toFixed(0)}%) + (Keywords/TF-IDF × ${(MATCH_WEIGHTS.keywords * 100).toFixed(0)}%) + (Formatting × ${(MATCH_WEIGHTS.formatting * 100).toFixed(0)}%)`,
  };

  return {
    matchScore,
    matchedSkills: allMatched,
    missingSkills: allMissing,
    partialSkills: allPartial,
    relevantExperience: exp.relevant,
    skillGapPercent,
    recommendations: [...new Set(recommendations)].slice(0, 8),
    breakdown,
    semanticSimilarity: Math.round(semanticSim * 1000) / 10,
    tfidfSimilarity: Math.round(tfidfSim * 1000) / 10,
  };
}

export function extractJobFieldsFromDescription(description: string): {
  requiredSkills: string[];
  preferredSkills: string[];
  keywords: string[];
  responsibilities: string[];
  educationRequirement: string | null;
} {
  const lower = description.toLowerCase();
  const allSkills = extractSkillsFromText(description).all;

  // Heuristic split: look for "required" and "preferred/nice to have" sections
  const required: string[] = [];
  const preferred: string[] = [];
  const lines = description.split("\n");
  let mode: "none" | "required" | "preferred" | "responsibilities" = "none";
  const responsibilities: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    const l = line.toLowerCase();
    if (/^(required skills|requirements|must have|what you need|qualifications|minimum qualifications)/i.test(l)) { mode = "required"; continue; }
    if (/^(preferred|nice to have|bonus|good to have|desired|preferred qualifications)/i.test(l)) { mode = "preferred"; continue; }
    if (/^(responsibilities|what you'll do|what you will do|role|duties)/i.test(l)) { mode = "responsibilities"; continue; }
    if (/^(about|benefits|perks|who we are)/i.test(l)) { mode = "none"; continue; }

    const cleaned = line.replace(/^[•\-\*\u2022]\s*/, "").trim();
    if (!cleaned) continue;
    const skillsInLine = extractSkillsFromText(cleaned).all;
    if (mode === "required") {
      required.push(...skillsInLine);
      // also treat short lines as skill names
      if (skillsInLine.length === 0 && cleaned.length < 40 && /^[A-Za-z0-9+#.\s/-]+$/.test(cleaned)) required.push(cleaned);
    } else if (mode === "preferred") {
      preferred.push(...skillsInLine);
      if (skillsInLine.length === 0 && cleaned.length < 40 && /^[A-Za-z0-9+#.\s/-]+$/.test(cleaned)) preferred.push(cleaned);
    } else if (mode === "responsibilities") {
      responsibilities.push(cleaned.slice(0, 200));
    }
  }

  // Fallback: if no explicit sections found, treat all detected skills as required
  const finalRequired = [...new Set((required.length > 0 ? required : allSkills).map(normalizeSkill).filter(Boolean))];
  const finalPreferred = [...new Set(preferred.map(normalizeSkill).filter((s) => !finalRequired.map((r) => r.toLowerCase()).includes(s.toLowerCase())))];

  // Education requirement
  let educationRequirement: string | null = null;
  const eduMatch = description.match(/\b(bachelor(?:'s)?|master(?:'s)?|b\.?tech|m\.?tech|b\.?e\.?|m\.?s\.?|mba|ph\.?d|bca|mca|degree)\b[^.\n]{0,80}/i);
  if (eduMatch) educationRequirement = eduMatch[0].trim().slice(0, 120);

  // Keywords = all skills + some meaningful nouns
  const keywords = [...new Set([...finalRequired, ...finalPreferred, ...allSkills])].slice(0, 30);

  return {
    requiredSkills: finalRequired.slice(0, 20),
    preferredSkills: finalPreferred.slice(0, 15),
    keywords,
    responsibilities: responsibilities.slice(0, 10),
    educationRequirement,
  };
}
