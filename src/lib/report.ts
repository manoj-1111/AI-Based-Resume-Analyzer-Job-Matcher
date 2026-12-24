import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "pdf-lib";
import type { ParsedResume, AnalysisBreakdown } from "@/db/schema";
import type { MatchResult } from "./matcher";

type ReportInput = {
  candidateName: string;
  candidateEmail: string;
  resumeFileName: string;
  analyzedAt: string;
  parsed: ParsedResume;
  overallScore: number;
  atsScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  formattingScore: number;
  keywordScore: number;
  breakdown: AnalysisBreakdown;
  suggestions: string[];
  match?: (MatchResult & { jobTitle: string; company: string }) | null;
};

export async function generateAnalysisReportPdf(input: ReportInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);

  const margin = 50;
  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const contentWidth = pageWidth - margin * 2;
  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const colors = {
    ink: rgb(0.12, 0.14, 0.2),
    muted: rgb(0.35, 0.38, 0.45),
    accent: rgb(0.23, 0.37, 0.92),
    green: rgb(0.13, 0.6, 0.36),
    amber: rgb(0.82, 0.52, 0.1),
    red: rgb(0.82, 0.2, 0.2),
    line: rgb(0.85, 0.87, 0.92),
    soft: rgb(0.95, 0.96, 0.98),
  };

  function ensureSpace(needed: number) {
    if (y - needed < margin + 30) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
      drawFooter();
    }
  }

  function drawFooter() {
    const text = "AI-Based Resume Analyzer & Job Matcher — Generated Report";
    const size = 8;
    page.drawText(text, { x: margin, y: 25, size, font, color: colors.muted });
    page.drawText(`Page ${doc.getPageCount()}`, { x: pageWidth - margin - 40, y: 25, size, font, color: colors.muted });
  }

  function drawText(text: string, opts: { x?: number; size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; maxWidth?: number; lineHeight?: number }) {
    const size = opts.size ?? 10;
    const f = opts.font ?? font;
    const color = opts.color ?? colors.ink;
    const maxWidth = opts.maxWidth ?? contentWidth;
    const lineHeight = opts.lineHeight ?? size * 1.45;
    const lines = wrapText(text, f, size, maxWidth);
    for (const line of lines) {
      ensureSpace(lineHeight + 2);
      page.drawText(line, { x: opts.x ?? margin, y, size, font: f, color });
      y -= lineHeight;
    }
  }

  function wrapText(text: string, f: PDFFont, size: number, maxWidth: number): string[] {
    const paragraphs = String(text).split(/\n/);
    const out: string[] = [];
    for (const para of paragraphs) {
      if (!para.trim()) { out.push(""); continue; }
      const words = para.split(/\s+/);
      let line = "";
      for (const word of words) {
        const test = line ? line + " " + word : word;
        const width = f.widthOfTextAtSize(test, size);
        if (width > maxWidth && line) {
          out.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    }
    return out.length ? out : [""];
  }

  function sectionTitle(title: string) {
    ensureSpace(40);
    y -= 6;
    page.drawRectangle({ x: margin, y: y - 4, width: contentWidth, height: 22, color: colors.soft });
    page.drawText(title, { x: margin + 8, y: y + 2, size: 12, font: bold, color: colors.accent });
    y -= 28;
  }

  function labelValue(label: string, value: string) {
    ensureSpace(16);
    const labelText = `${label}: `;
    page.drawText(labelText, { x: margin, y, size: 10, font: bold, color: colors.ink });
    const lw = bold.widthOfTextAtSize(labelText, 10);
    const lines = wrapText(value, font, 10, contentWidth - lw);
    if (lines.length === 0) { y -= 14; return; }
    page.drawText(lines[0], { x: margin + lw, y, size: 10, font, color: colors.muted });
    y -= 14;
    for (let i = 1; i < lines.length; i++) {
      ensureSpace(14);
      page.drawText(lines[i], { x: margin + lw, y, size: 10, font, color: colors.muted });
      y -= 14;
    }
  }

  function bullet(text: string, indent = 10) {
    const bulletX = margin + indent;
    const lines = wrapText(text, font, 9.5, contentWidth - indent - 10);
    for (let i = 0; i < lines.length; i++) {
      ensureSpace(14);
      if (i === 0) page.drawText("•", { x: bulletX, y, size: 10, font, color: colors.accent });
      page.drawText(lines[i], { x: bulletX + 10, y, size: 9.5, font, color: colors.muted });
      y -= 13;
    }
  }

  function scoreBar(label: string, score: number) {
    ensureSpace(20);
    page.drawText(label, { x: margin, y, size: 9.5, font, color: colors.ink });
    const barX = margin + 180;
    const barW = 220;
    const barH = 8;
    page.drawRectangle({ x: barX, y: y - 1, width: barW, height: barH, color: rgb(0.9, 0.91, 0.94) });
    const fill = clamp(score, 0, 100) / 100 * barW;
    const barColor = score >= 80 ? colors.green : score >= 60 ? colors.amber : colors.red;
    page.drawRectangle({ x: barX, y: y - 1, width: fill, height: barH, color: barColor });
    page.drawText(`${score}/100`, { x: barX + barW + 10, y, size: 9.5, font: bold, color: barColor });
    y -= 18;
  }

  function clamp(n: number, min: number, max: number) { return Math.min(max, Math.max(min, n)); }

  // Header
  drawFooter();
  page.drawText("Resume Analysis Report", { x: margin, y, size: 24, font: bold, color: colors.ink });
  y -= 18;
  page.drawText("AI-Based Resume Analyzer & Job Matcher", { x: margin, y, size: 11, font, color: colors.accent });
  y -= 10;
  page.drawLine({ start: { x: margin, y }, end: { x: pageWidth - margin, y }, thickness: 1, color: colors.line });
  y -= 20;

  // Candidate info
  sectionTitle("Candidate Information");
  labelValue("Name", input.parsed.fullName || input.candidateName || "Not found");
  labelValue("Email", input.parsed.email || input.candidateEmail || "Not found");
  labelValue("Phone", input.parsed.phone || "Not found");
  labelValue("Location", input.parsed.location || "Not found");
  labelValue("Resume File", input.resumeFileName);
  labelValue("Analyzed On", input.analyzedAt);

  // Scores
  sectionTitle("Score Overview");
  scoreBar("Overall Resume Score", input.overallScore);
  scoreBar("ATS Readiness Score", input.atsScore);
  scoreBar("Skills Score", input.skillsScore);
  scoreBar("Experience Score", input.experienceScore);
  scoreBar("Education Score", input.educationScore);
  scoreBar("Formatting Score", input.formattingScore);
  scoreBar("Keyword Relevance", input.keywordScore);
  y -= 4;
  drawText("Note: The ATS Readiness Score is a heuristic estimate based on resume structure and content. It is not a score from a real third-party ATS system.", { size: 8.5, color: colors.muted });

  // Summary
  sectionTitle("Resume Overview");
  labelValue("Professional Summary", input.parsed.summary || "Not found");
  labelValue("Technical Skills Detected", input.parsed.skills.length > 0 ? input.parsed.skills.join(", ") : "None detected");
  labelValue("Soft Skills Detected", input.parsed.softSkills.length > 0 ? input.parsed.softSkills.join(", ") : "None detected");
  labelValue("Languages", input.parsed.languages.length > 0 ? input.parsed.languages.join(", ") : "Not found");

  // Education
  sectionTitle("Education Analysis");
  if (input.parsed.education.length === 0) {
    drawText("No education entries detected.", { color: colors.muted });
  } else {
    for (const edu of input.parsed.education) {
      bullet(`${edu.degree} — ${edu.institution} (${edu.year})`);
    }
  }
  y -= 4;
  for (const issue of input.breakdown.education.issues) bullet(`Issue: ${issue}`);

  // Experience
  sectionTitle("Experience Analysis");
  if (input.parsed.experience.length === 0) {
    drawText("No experience entries detected.", { color: colors.muted });
  } else {
    for (const exp of input.parsed.experience) {
      bullet(`${exp.title} — ${exp.company} (${exp.duration})`);
      for (const b of exp.bullets.slice(0, 2)) bullet(`  - ${b}`, 20);
    }
  }
  y -= 4;
  for (const issue of input.breakdown.experience.issues) bullet(`Issue: ${issue}`);

  // Projects & Certifications
  sectionTitle("Projects & Certifications");
  if (input.parsed.projects.length === 0) drawText("Projects: None detected.", { color: colors.muted });
  else {
    labelValue("Projects", "");
    for (const p of input.parsed.projects) bullet(`${p.name}${p.technologies.length ? ` [${p.technologies.join(", ")}]` : ""}`);
  }
  y -= 4;
  labelValue("Certifications", input.parsed.certifications.length > 0 ? input.parsed.certifications.join(", ") : "None detected");

  // Formatting
  sectionTitle("Formatting & ATS Checks");
  for (const [k, v] of Object.entries(input.breakdown.formatting.checks)) {
    bullet(`${v ? "[PASS]" : "[WARN]"} ${k.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}`);
  }

  // Keywords
  sectionTitle("Matched Keywords & Skills");
  labelValue("Top Keywords", input.breakdown.keywords.topKeywords.length > 0 ? input.breakdown.keywords.topKeywords.join(", ") : "None detected");
  if (input.breakdown.keywords.issues.length > 0) {
    for (const issue of input.breakdown.keywords.issues) bullet(`Issue: ${issue}`);
  }

  // Job match (if provided)
  if (input.match) {
    sectionTitle("Job Compatibility");
    labelValue("Job", `${input.match.jobTitle} at ${input.match.company}`);
    scoreBar("Job Match Score", input.match.matchScore);
    labelValue("TF-IDF Similarity", `${input.match.tfidfSimilarity.toFixed(1)}%`);
    labelValue("Semantic Overlap", `${input.match.semanticSimilarity.toFixed(1)}%`);
    labelValue("Skill Gap", `${input.match.skillGapPercent}%`);
    labelValue("Matched Skills", input.match.matchedSkills.length > 0 ? input.match.matchedSkills.join(", ") : "None");
    labelValue("Missing Skills", input.match.missingSkills.length > 0 ? input.match.missingSkills.join(", ") : "None");
    labelValue("Partially Matched", input.match.partialSkills.length > 0 ? input.match.partialSkills.join(", ") : "None");
    if (input.match.relevantExperience.length > 0) {
      labelValue("Relevant Experience", input.match.relevantExperience.join("; "));
    }
  }

  // Recommendations
  sectionTitle("Improvement Recommendations");
  const allRecs = [...input.suggestions, ...(input.match?.recommendations || [])];
  const unique = [...new Set(allRecs)];
  if (unique.length === 0) {
    drawText("No recommendations available.", { color: colors.muted });
  } else {
    unique.forEach((r, i) => bullet(`${i + 1}. ${r}`, 0));
  }

  // Footer on last page
  drawFooter();

  return doc.save();
}
