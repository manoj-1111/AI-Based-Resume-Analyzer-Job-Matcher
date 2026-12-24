import { extractSkillsFromText } from "./skills";
import type { ParsedResume, EducationEntry, ExperienceEntry, ProjectEntry } from "@/db/schema";
import { createRequire } from "module";

export async function extractTextFromBuffer(
  buffer: Buffer,
  fileType: "pdf" | "docx"
): Promise<string> {
  if (fileType === "pdf") {
    // pdf-parse v1.1.1: import the internal implementation to avoid the test-file side effect
    const require = createRequire(import.meta.url);
    const pdfParse = require("pdf-parse/lib/pdf-parse.js") as (b: Buffer) => Promise<{ text: string }>;
    const data = await pdfParse(buffer);
    return cleanText(String(data.text || ""));
  }

  if (fileType === "docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return cleanText(String(result.value || ""));
  }

  throw new Error("Unsupported file type");
}

function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ \u00A0]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .join("\n")
    .trim();
}

const SECTION_ALIASES: Record<string, string[]> = {
  summary: ["summary", "professional summary", "profile", "about me", "objective", "career objective", "professional profile", "about"],
  experience: ["experience", "work experience", "professional experience", "employment", "employment history", "work history", "internships", "internship experience"],
  education: ["education", "academic background", "academics", "educational qualifications", "qualifications"],
  skills: ["skills", "technical skills", "core skills", "key skills", "skills & abilities", "technologies", "tech stack", "tools & technologies", "technical competencies", "competencies"],
  projects: ["projects", "personal projects", "academic projects", "project experience", "key projects", "selected projects"],
  certifications: ["certifications", "certificates", "licenses", "certification", "courses", "training"],
  achievements: ["achievements", "accomplishments", "awards", "honors", "honours", "activities"],
  languages: ["languages", "language"],
};

function normalizeHeading(line: string): string {
  return line
    .toLowerCase()
    .replace(/[^a-z0-9\s&]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function detectSection(line: string): string | null {
  const normalized = normalizeHeading(line);
  if (!normalized || normalized.length > 45) return null;
  for (const [section, aliases] of Object.entries(SECTION_ALIASES)) {
    for (const alias of aliases) {
      if (normalized === alias || normalized === alias + "s") return section;
    }
  }
  // Heuristic: line is short, mostly uppercase in original, and contains a keyword
  const isHeadingLike = line.trim().length < 50 && (line === line.toUpperCase() || /^[A-Z][A-Za-z\s&]+:?$/.test(line.trim()));
  if (isHeadingLike) {
    for (const [section, aliases] of Object.entries(SECTION_ALIASES)) {
      for (const alias of aliases) {
        if (normalized.includes(alias)) return section;
      }
    }
  }
  return null;
}

function splitIntoSections(text: string): { header: string; sections: Record<string, string> } {
  const lines = text.split("\n");
  const sections: Record<string, string> = {};
  let currentSection = "header";
  let headerLines: string[] = [];
  let buffer: string[] = [];

  const flush = () => {
    if (currentSection === "header") {
      headerLines = buffer;
    } else {
      sections[currentSection] = (sections[currentSection] ? sections[currentSection] + "\n" : "") + buffer.join("\n").trim();
    }
    buffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const section = detectSection(trimmed);
    if (section) {
      flush();
      currentSection = section;
      continue;
    }
    // Also detect ALL CAPS headings that weren't matched
    if (trimmed.length > 2 && trimmed.length < 40 && trimmed === trimmed.toUpperCase() && /^[A-Z\s&]+$/.test(trimmed)) {
      // unknown section heading - treat as boundary but don't capture
      const known = detectSection(trimmed);
      if (!known) {
        // Could be an unknown section; keep content in current section but note boundary
      }
    }
    buffer.push(line);
  }
  flush();

  return { header: headerLines.join("\n").trim(), sections };
}

function extractEmail(text: string): string | null {
  const match = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return match ? match[0] : null;
}

function extractPhone(text: string): string | null {
  const match = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/);
  if (!match) return null;
  const digits = match[0].replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return match[0].trim();
}

function extractLinks(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)]+|(?:www\.)[^\s)]+|(?:linkedin\.com\/[^\s)]+)|(?:github\.com\/[^\s)]+)/gi) || [];
  return [...new Set(matches.map((m) => m.replace(/[.,;:]+$/, "")))];
}

function extractLocation(text: string): string | null {
  // Look for common patterns like "City, State" or "City, Country"
  const patterns = [
    /(?:location|address|based in)[:\s]+([A-Za-z\s,]+(?:,\s*[A-Za-z\s]+){0,2})/i,
    /\b([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?,\s*(?:[A-Z]{2}|[A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?))\b/,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) {
      const loc = m[1].trim().replace(/\s+/g, " ");
      if (loc.length >= 3 && loc.length <= 60 && !/@/.test(loc)) return loc;
    }
  }
  return null;
}

function extractName(header: string, fullText: string): string | null {
  const lines = header.split("\n").map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (/@/.test(line)) continue;
    if (/https?:|www\.|linkedin|github/i.test(line)) continue;
    if (/\d{3,}/.test(line)) continue;
    if (line.length < 3 || line.length > 60) continue;
    if (/^(resume|curriculum vitae|cv|portfolio|profile)$/i.test(line)) continue;
    // Looks like a name: mostly letters and spaces, 2-5 words
    const words = line.split(/\s+/);
    if (words.length >= 1 && words.length <= 5 && words.every((w) => /^[A-Za-z.'-]+$/.test(w))) {
      return line;
    }
  }
  // Fallback: first line
  if (lines[0] && lines[0].length < 60 && !/@/.test(lines[0])) {
    const words = lines[0].split(/\s+/);
    if (words.length <= 5) return lines[0];
  }
  return null;
}

function extractSummary(sections: Record<string, string>, header: string): string | null {
  if (sections.summary) {
    const s = sections.summary.trim();
    return s.length > 20 ? s.slice(0, 800) : null;
  }
  // Sometimes summary is in header after name/contact
  const lines = header.split("\n").map((l) => l.trim()).filter(Boolean);
  const nonContact = lines.filter((l) => !/@/.test(l) && !/\d{3,}.*\d{3,}/.test(l) && !/https?:|linkedin|github/i.test(l) && l.split(/\s+/).length > 6);
  if (nonContact.length > 0) {
    return nonContact.join(" ").slice(0, 800);
  }
  return null;
}

function parseEducation(text: string | undefined): EducationEntry[] {
  if (!text) return [];
  const entries: EducationEntry[] = [];
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  // Group by lines that look like degree/institution headers
  let current: EducationEntry | null = null;
  for (const line of lines) {
    const yearMatch = line.match(/\b(19|20)\d{2}\b(?:\s*[-–to]+\s*(?:19|20)\d{2}|(?:\s*[-–to]+\s*present|current))?/i);
    const degreeLike = /\b(b\.?tech|b\.?e\.?|b\.?sc|b\.?a\.?|bachelor|master|m\.?tech|m\.?s\.?|m\.?sc|mba|ph\.?d|diploma|associate|bca|mca|bcom|mcom|high school|secondary|senior secondary)\b/i.test(line);
    const institutionLike = /\b(university|college|institute|school|academy|polytechnic)\b/i.test(line);

    if (degreeLike || (institutionLike && !current)) {
      if (current) entries.push(current);
      current = {
        degree: degreeLike ? line.replace(/\s*\|.*$/, "").trim() : "",
        institution: institutionLike && !degreeLike ? line : "",
        year: yearMatch ? yearMatch[0] : "",
        details: "",
      };
    } else if (current) {
      if (!current.institution && institutionLike) {
        current.institution = line;
      } else if (!current.year && yearMatch) {
        current.year = yearMatch[0];
      } else if (!current.degree && degreeLike) {
        current.degree = line;
      } else {
        current.details = (current.details ? current.details + " " : "") + line;
      }
      // If the line itself contains institution and we already have degree
      if (!current.institution && institutionLike) current.institution = line;
      if (!current.year && yearMatch) current.year = yearMatch[0];
    } else if (institutionLike || yearMatch) {
      current = {
        degree: degreeLike ? line : "",
        institution: institutionLike ? line : "",
        year: yearMatch ? yearMatch[0] : "",
        details: "",
      };
    }
  }
  if (current) entries.push(current);

  // Fallback: if nothing parsed but text exists, create a single entry
  if (entries.length === 0 && text.trim().length > 10) {
    entries.push({ degree: lines[0] || "Not specified", institution: lines[1] || "", year: (text.match(/\b(19|20)\d{2}\b/) || [""])[0], details: lines.slice(2).join(" ") });
  }

  return entries.slice(0, 10).map((e) => ({
    degree: e.degree || "Not specified",
    institution: e.institution || "Not specified",
    year: e.year || "Not specified",
    details: e.details.slice(0, 300),
  }));
}

function parseExperience(text: string | undefined): ExperienceEntry[] {
  if (!text) return [];
  const entries: ExperienceEntry[] = [];
  const lines = text.split("\n").map((l) => l.replace(/^[•\-\*\u2022]\s*/, "").trim()).filter(Boolean);

  let current: ExperienceEntry | null = null;
  const datePattern = /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4})\s*[-–to]+\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4}|present|current)/i;
  const yearRange = /\b(19|20)\d{2}\s*[-–to]+\s*((19|20)\d{2}|present|current)\b/i;

  for (const raw of text.split("\n")) {
    const line = raw.replace(/^[•\-\*\u2022]\s*/, "").trim();
    if (!line) continue;
    const isBullet = /^\s*[•\-\*\u2022]/.test(raw) || /^[-*]\s/.test(raw);
    const hasDate = datePattern.test(line) || yearRange.test(line);
    const roleLike = /\b(engineer|developer|analyst|manager|intern|designer|consultant|lead|architect|scientist|administrator|specialist|coordinator|associate|officer|teacher|freelance|founder|director|head)\b/i.test(line);

    if ((hasDate || (roleLike && !isBullet && line.length < 100)) && !isBullet) {
      if (current) entries.push(current);
      const dateMatch = line.match(datePattern) || line.match(yearRange);
      current = {
        title: line.replace(dateMatch?.[0] || "", "").replace(/[|@]/g, " ").replace(/\s+/g, " ").trim() || line,
        company: "",
        duration: dateMatch ? dateMatch[0] : "Not specified",
        bullets: [],
      };
      // Try to split title/company by | or @ or at
      const parts = current.title.split(/\s+[|@]\s+|\s+at\s+|\s+[-–]\s+/);
      if (parts.length >= 2) {
        current.title = parts[0].trim();
        current.company = parts.slice(1).join(" ").trim();
      }
    } else if (current) {
      if (!current.company && !isBullet && line.length < 80 && !hasDate && /\b(inc|ltd|llc|corp|technologies|solutions|systems|labs|studio|company|pvt|private)\b/i.test(line)) {
        current.company = line;
      } else if (isBullet || line.length > 30) {
        current.bullets.push(line.slice(0, 300));
      } else if (!current.company && current.bullets.length === 0) {
        current.company = line;
      } else {
        current.bullets.push(line.slice(0, 300));
      }
    } else {
      // Orphan line - start a new entry if it looks meaningful
      if (line.length > 10) {
        current = { title: line, company: "", duration: "Not specified", bullets: [] };
      }
    }
  }
  if (current) entries.push(current);

  return entries.slice(0, 15).map((e) => ({
    title: e.title || "Not specified",
    company: e.company || "Not specified",
    duration: e.duration || "Not specified",
    bullets: e.bullets.slice(0, 8),
  }));
}

function parseProjects(text: string | undefined): ProjectEntry[] {
  if (!text) return [];
  const entries: ProjectEntry[] = [];

  let current: ProjectEntry | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const isBullet = /^[•\-\*\u2022]/.test(line);
    const cleaned = line.replace(/^[•\-\*\u2022]\s*/, "").trim();
    if (!cleaned) continue;

    if (!isBullet && cleaned.length < 100 && !current) {
      current = { name: cleaned.split(/[|:]/)[0].trim(), description: cleaned.includes(":") ? cleaned.split(":").slice(1).join(":").trim() : "", technologies: extractTechTokens(cleaned) };
    } else if (!isBullet && cleaned.length < 100 && current && current.description.length > 0) {
      // new project
      entries.push({ name: current.name, description: current.description, technologies: current.technologies });
      current = { name: cleaned.split(/[|:]/)[0].trim(), description: cleaned.includes(":") ? cleaned.split(":").slice(1).join(":").trim() : "", technologies: extractTechTokens(cleaned) };
    } else if (current) {
      current.description = (current.description ? current.description + " " : "") + cleaned;
      current.technologies = [...new Set([...current.technologies, ...extractTechTokens(cleaned)])];
    } else {
      current = { name: cleaned.slice(0, 80), description: "", technologies: [] };
    }
  }
  if (current) entries.push(current);

  // fallback
  if (entries.length === 0) {
    const lines = text.split("\n").map((l) => l.replace(/^[•\-\*\u2022]\s*/, "").trim()).filter(Boolean);
    for (const line of lines) {
      if (line.length > 10) {
        entries.push({ name: line.slice(0, 80), description: line.length > 80 ? line : "", technologies: extractTechTokens(line) });
      }
    }
  }

  return entries.slice(0, 10).map((e) => ({
    name: e.name || "Untitled Project",
    description: e.description.slice(0, 500),
    technologies: e.technologies.slice(0, 10),
  }));
}

function extractTechTokens(text: string): string[] {
  const { all } = extractSkillsFromText(text);
  return all.slice(0, 8);
}

function parseListSection(text: string | undefined): string[] {
  if (!text) return [];
  const items: string[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/^[•\-\*\u2022]\s*/, "").trim();
    if (!line) continue;
    // split by commas if it's a single line list
    if (!raw.trim().startsWith("•") && !raw.trim().startsWith("-") && line.includes(",") && line.length < 300) {
      for (const part of line.split(/[,|]/)) {
        const p = part.trim();
        if (p.length >= 2 && p.length <= 80) items.push(p);
      }
    } else {
      if (line.length >= 2 && line.length <= 200) items.push(line);
    }
  }
  return [...new Set(items)].slice(0, 20);
}

function parseLanguages(text: string | undefined): string[] {
  if (!text) return [];
  const known = ["english", "hindi", "spanish", "french", "german", "chinese", "mandarin", "japanese", "korean", "arabic", "portuguese", "russian", "italian", "tamil", "telugu", "kannada", "malayalam", "marathi", "bengali", "gujarati", "punjabi", "urdu"];
  const found: string[] = [];
  const lower = text.toLowerCase();
  for (const lang of known) {
    if (new RegExp(`\\b${lang}\\b`, "i").test(lower)) {
      found.push(lang.charAt(0).toUpperCase() + lang.slice(1));
    }
  }
  // Also pick up capitalized words from the section
  if (found.length === 0) {
    return parseListSection(text).slice(0, 10);
  }
  return found;
}

export function parseResumeText(text: string): ParsedResume {
  const { header, sections } = splitIntoSections(text);
  const email = extractEmail(text);
  const phone = extractPhone(text);
  const links = extractLinks(text);
  const location = extractLocation(header) || extractLocation(text.slice(0, 500));
  const fullName = extractName(header, text);
  const summary = extractSummary(sections, header);

  // Skills
  const skillsFromSection = sections.skills ? extractSkillsFromText(sections.skills) : { technical: [], soft: [], all: [] };
  const skillsFromFull = extractSkillsFromText(text);
  const allTechnical = [...new Set([...skillsFromSection.technical, ...skillsFromFull.technical])];
  const allSoft = [...new Set([...skillsFromSection.soft, ...skillsFromFull.soft])];

  const education = parseEducation(sections.education);
  const experience = parseExperience(sections.experience);
  const projects = parseProjects(sections.projects);
  const certifications = parseListSection(sections.certifications);
  const achievements = parseListSection(sections.achievements);
  const languages = parseLanguages(sections.languages);

  return {
    fullName,
    email,
    phone,
    location,
    summary,
    skills: allTechnical,
    softSkills: allSoft,
    education,
    experience,
    projects,
    certifications,
    achievements,
    languages,
    links,
    rawSections: {
      ...sections,
      header,
    },
  };
}
