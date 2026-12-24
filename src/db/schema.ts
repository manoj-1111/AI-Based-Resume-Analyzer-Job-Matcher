import {
  pgTable,
  text,
  timestamp,
  uuid,
  integer,
  boolean,
  jsonb,
  varchar,
  real,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("candidate"), // candidate | admin
  location: varchar("location", { length: 120 }),
  headline: varchar("headline", { length: 200 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("prt_user_idx").on(t.userId),
]);

export const resumes = pgTable("resumes", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileType: varchar("file_type", { length: 20 }).notNull(), // pdf | docx
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  extractedText: text("extracted_text"),
  parsedJson: jsonb("parsed_json").$type<ParsedResume>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("resumes_user_idx").on(t.userId),
]);

export const resumeAnalyses = pgTable("resume_analyses", {
  id: uuid("id").defaultRandom().primaryKey(),
  resumeId: uuid("resume_id").notNull().references(() => resumes.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  overallScore: integer("overall_score").notNull().default(0),
  atsScore: integer("ats_score").notNull().default(0),
  skillsScore: integer("skills_score").notNull().default(0),
  experienceScore: integer("experience_score").notNull().default(0),
  educationScore: integer("education_score").notNull().default(0),
  formattingScore: integer("formatting_score").notNull().default(0),
  keywordScore: integer("keyword_score").notNull().default(0),
  breakdownJson: jsonb("breakdown_json").$type<AnalysisBreakdown>(),
  suggestionsJson: jsonb("suggestions_json").$type<string[]>().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("analyses_resume_idx").on(t.resumeId),
  index("analyses_user_idx").on(t.userId),
]);

export const extractedSkills = pgTable("extracted_skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  resumeId: uuid("resume_id").notNull().references(() => resumes.id, { onDelete: "cascade" }),
  skill: varchar("skill", { length: 120 }).notNull(),
  category: varchar("category", { length: 40 }).notNull(), // technical | soft | language | tool
  confidence: real("confidence").notNull().default(1),
}, (t) => [
  index("skills_resume_idx").on(t.resumeId),
]);

export const jobs = pgTable("jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  title: varchar("title", { length: 200 }).notNull(),
  company: varchar("company", { length: 200 }).notNull(),
  location: varchar("location", { length: 200 }).notNull().default("Remote"),
  experienceLevel: varchar("experience_level", { length: 50 }).notNull().default("Mid"),
  description: text("description").notNull(),
  requiredSkills: jsonb("required_skills").$type<string[]>().default([]),
  preferredSkills: jsonb("preferred_skills").$type<string[]>().default([]),
  responsibilities: jsonb("responsibilities").$type<string[]>().default([]),
  keywords: jsonb("keywords").$type<string[]>().default([]),
  educationRequirement: varchar("education_requirement", { length: 200 }),
  category: varchar("category", { length: 100 }).default("General"),
  source: varchar("source", { length: 50 }).notNull().default("sample"),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("jobs_category_idx").on(t.category),
  index("jobs_location_idx").on(t.location),
]);

export const jobSkills = pgTable("job_skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobId: uuid("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  skill: varchar("skill", { length: 120 }).notNull(),
  type: varchar("type", { length: 20 }).notNull(), // required | preferred
}, (t) => [
  index("job_skills_job_idx").on(t.jobId),
]);

export const jobMatches = pgTable("job_matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  resumeId: uuid("resume_id").notNull().references(() => resumes.id, { onDelete: "cascade" }),
  jobId: uuid("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  matchScore: integer("match_score").notNull().default(0),
  matchedSkills: jsonb("matched_skills").$type<string[]>().default([]),
  missingSkills: jsonb("missing_skills").$type<string[]>().default([]),
  partialSkills: jsonb("partial_skills").$type<string[]>().default([]),
  relevantExperience: jsonb("relevant_experience").$type<string[]>().default([]),
  skillGapPercent: integer("skill_gap_percent").notNull().default(0),
  recommendations: jsonb("recommendations").$type<string[]>().default([]),
  breakdown: jsonb("breakdown").$type<MatchBreakdown>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("matches_resume_idx").on(t.resumeId),
  index("matches_job_idx").on(t.jobId),
  index("matches_user_idx").on(t.userId),
  uniqueIndex("matches_resume_job_unique").on(t.resumeId, t.jobId),
]);

export const savedJobs = pgTable("saved_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  jobId: uuid("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("saved_jobs_unique").on(t.userId, t.jobId),
]);

export const applications = pgTable("applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  jobId: uuid("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  resumeId: uuid("resume_id").references(() => resumes.id, { onDelete: "set null" }),
  status: varchar("status", { length: 30 }).notNull().default("Interested"),
  appliedDate: timestamp("applied_date", { withTimezone: true }),
  interviewDate: timestamp("interview_date", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("applications_user_idx").on(t.userId),
  index("applications_status_idx").on(t.status),
]);

export const learningRecommendations = pgTable("learning_recommendations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  resumeId: uuid("resume_id").notNull().references(() => resumes.id, { onDelete: "cascade" }),
  targetRole: varchar("target_role", { length: 200 }).notNull(),
  existingSkills: jsonb("existing_skills").$type<string[]>().default([]),
  missingSkills: jsonb("missing_skills").$type<string[]>().default([]),
  roadmap: jsonb("roadmap").$type<RoadmapStep[]>().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("lr_user_idx").on(t.userId),
  index("lr_resume_idx").on(t.resumeId),
]);

export const analysisReports = pgTable("analysis_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  analysisId: uuid("analysis_id").notNull().references(() => resumeAnalyses.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportPath: text("report_path"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("reports_analysis_idx").on(t.analysisId),
]);

export const reportedIssues = pgTable("reported_issues", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  subject: varchar("subject", { length: 200 }).notNull(),
  message: text("message").notNull(),
  status: varchar("status", { length: 30 }).notNull().default("open"), // open | in_review | resolved
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  resumes: many(resumes),
  jobs: many(jobs),
  applications: many(applications),
}));

export const resumesRelations = relations(resumes, ({ one, many }) => ({
  user: one(users, { fields: [resumes.userId], references: [users.id] }),
  analyses: many(resumeAnalyses),
  skills: many(extractedSkills),
  matches: many(jobMatches),
}));

export const resumeAnalysesRelations = relations(resumeAnalyses, ({ one }) => ({
  resume: one(resumes, { fields: [resumeAnalyses.resumeId], references: [resumes.id] }),
  user: one(users, { fields: [resumeAnalyses.userId], references: [users.id] }),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  creator: one(users, { fields: [jobs.createdBy], references: [users.id] }),
  skills: many(jobSkills),
  matches: many(jobMatches),
}));

export const jobMatchesRelations = relations(jobMatches, ({ one }) => ({
  resume: one(resumes, { fields: [jobMatches.resumeId], references: [resumes.id] }),
  job: one(jobs, { fields: [jobMatches.jobId], references: [jobs.id] }),
  user: one(users, { fields: [jobMatches.userId], references: [users.id] }),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  user: one(users, { fields: [applications.userId], references: [users.id] }),
  job: one(jobs, { fields: [applications.jobId], references: [jobs.id] }),
  resume: one(resumes, { fields: [applications.resumeId], references: [resumes.id] }),
}));

// Types
export type ParsedResume = {
  fullName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  summary: string | null;
  skills: string[];
  softSkills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  certifications: string[];
  achievements: string[];
  languages: string[];
  links: string[];
  rawSections: Record<string, string>;
};

export type EducationEntry = {
  degree: string;
  institution: string;
  year: string;
  details: string;
};

export type ExperienceEntry = {
  title: string;
  company: string;
  duration: string;
  bullets: string[];
};

export type ProjectEntry = {
  name: string;
  description: string;
  technologies: string[];
};

export type ScoreComponent = {
  score: number;
  maxScore: number;
  weight: number;
  weighted: number;
  details: string;
  evidence: string[];
  issues: string[];
};

export type AnalysisBreakdown = {
  contact: ScoreComponent & { found: Record<string, boolean> };
  summary: ScoreComponent;
  skills: ScoreComponent & { detected: string[]; technical: string[]; soft: string[] };
  experience: ScoreComponent & { count: number };
  education: ScoreComponent & { count: number };
  projects: ScoreComponent & { count: number };
  certifications: ScoreComponent & { count: number };
  formatting: ScoreComponent & { checks: Record<string, boolean> };
  keywords: ScoreComponent & { topKeywords: string[] };
  atsReadiness: {
    score: number;
    notes: string[];
  };
};

export type MatchBreakdown = {
  requiredSkills: ScoreComponent & { matched: string[]; missing: string[]; total: number };
  preferredSkills: ScoreComponent & { matched: string[]; missing: string[]; total: number };
  experience: ScoreComponent;
  education: ScoreComponent;
  keywords: ScoreComponent & { matched: string[]; missing: string[] };
  formatting: ScoreComponent;
  overallFormula: string;
};

export type RoadmapStep = {
  phase: string;
  title: string;
  description: string;
  skills: string[];
  resources: string[];
};
