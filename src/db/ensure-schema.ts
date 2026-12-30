import { sql } from "drizzle-orm";
import { db } from "@/db";

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "name" varchar(120) NOT NULL,
    "email" varchar(255) NOT NULL UNIQUE,
    "password_hash" text NOT NULL,
    "role" varchar(20) DEFAULT 'candidate' NOT NULL,
    "location" varchar(120),
    "headline" varchar(200),
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "token_hash" text NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "used_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "prt_user_idx" ON "password_reset_tokens" ("user_id")`,
  `CREATE TABLE IF NOT EXISTS "resumes" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "file_name" varchar(255) NOT NULL,
    "file_type" varchar(20) NOT NULL,
    "file_size" integer NOT NULL,
    "file_path" text NOT NULL,
    "extracted_text" text,
    "parsed_json" jsonb,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "resumes_user_idx" ON "resumes" ("user_id")`,
  `CREATE TABLE IF NOT EXISTS "resume_analyses" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "resume_id" uuid NOT NULL REFERENCES "resumes"("id") ON DELETE cascade,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "overall_score" integer DEFAULT 0 NOT NULL,
    "ats_score" integer DEFAULT 0 NOT NULL,
    "skills_score" integer DEFAULT 0 NOT NULL,
    "experience_score" integer DEFAULT 0 NOT NULL,
    "education_score" integer DEFAULT 0 NOT NULL,
    "formatting_score" integer DEFAULT 0 NOT NULL,
    "keyword_score" integer DEFAULT 0 NOT NULL,
    "breakdown_json" jsonb,
    "suggestions_json" jsonb DEFAULT '[]'::jsonb,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "analyses_resume_idx" ON "resume_analyses" ("resume_id")`,
  `CREATE INDEX IF NOT EXISTS "analyses_user_idx" ON "resume_analyses" ("user_id")`,
  `CREATE TABLE IF NOT EXISTS "extracted_skills" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "resume_id" uuid NOT NULL REFERENCES "resumes"("id") ON DELETE cascade,
    "skill" varchar(120) NOT NULL,
    "category" varchar(40) NOT NULL,
    "confidence" real DEFAULT 1 NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "skills_resume_idx" ON "extracted_skills" ("resume_id")`,
  `CREATE TABLE IF NOT EXISTS "jobs" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "created_by" uuid REFERENCES "users"("id") ON DELETE set null,
    "title" varchar(200) NOT NULL,
    "company" varchar(200) NOT NULL,
    "location" varchar(200) DEFAULT 'Remote' NOT NULL,
    "experience_level" varchar(50) DEFAULT 'Mid' NOT NULL,
    "description" text NOT NULL,
    "required_skills" jsonb DEFAULT '[]'::jsonb,
    "preferred_skills" jsonb DEFAULT '[]'::jsonb,
    "responsibilities" jsonb DEFAULT '[]'::jsonb,
    "keywords" jsonb DEFAULT '[]'::jsonb,
    "education_requirement" varchar(200),
    "category" varchar(100) DEFAULT 'General',
    "source" varchar(50) DEFAULT 'sample' NOT NULL,
    "is_sample" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "jobs_category_idx" ON "jobs" ("category")`,
  `CREATE INDEX IF NOT EXISTS "jobs_location_idx" ON "jobs" ("location")`,
  `CREATE TABLE IF NOT EXISTS "job_skills" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "job_id" uuid NOT NULL REFERENCES "jobs"("id") ON DELETE cascade,
    "skill" varchar(120) NOT NULL,
    "type" varchar(20) NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "job_skills_job_idx" ON "job_skills" ("job_id")`,
  `CREATE TABLE IF NOT EXISTS "job_matches" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "resume_id" uuid NOT NULL REFERENCES "resumes"("id") ON DELETE cascade,
    "job_id" uuid NOT NULL REFERENCES "jobs"("id") ON DELETE cascade,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "match_score" integer DEFAULT 0 NOT NULL,
    "matched_skills" jsonb DEFAULT '[]'::jsonb,
    "missing_skills" jsonb DEFAULT '[]'::jsonb,
    "partial_skills" jsonb DEFAULT '[]'::jsonb,
    "relevant_experience" jsonb DEFAULT '[]'::jsonb,
    "skill_gap_percent" integer DEFAULT 0 NOT NULL,
    "recommendations" jsonb DEFAULT '[]'::jsonb,
    "breakdown" jsonb,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "matches_resume_idx" ON "job_matches" ("resume_id")`,
  `CREATE INDEX IF NOT EXISTS "matches_job_idx" ON "job_matches" ("job_id")`,
  `CREATE INDEX IF NOT EXISTS "matches_user_idx" ON "job_matches" ("user_id")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "matches_resume_job_unique" ON "job_matches" ("resume_id", "job_id")`,
  `CREATE TABLE IF NOT EXISTS "saved_jobs" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "job_id" uuid NOT NULL REFERENCES "jobs"("id") ON DELETE cascade,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "saved_jobs_unique" ON "saved_jobs" ("user_id", "job_id")`,
  `CREATE TABLE IF NOT EXISTS "applications" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "job_id" uuid NOT NULL REFERENCES "jobs"("id") ON DELETE cascade,
    "resume_id" uuid REFERENCES "resumes"("id") ON DELETE set null,
    "status" varchar(30) DEFAULT 'Interested' NOT NULL,
    "applied_date" timestamp with time zone,
    "interview_date" timestamp with time zone,
    "notes" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "applications_user_idx" ON "applications" ("user_id")`,
  `CREATE INDEX IF NOT EXISTS "applications_status_idx" ON "applications" ("status")`,
  `CREATE TABLE IF NOT EXISTS "learning_recommendations" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "resume_id" uuid NOT NULL REFERENCES "resumes"("id") ON DELETE cascade,
    "target_role" varchar(200) NOT NULL,
    "existing_skills" jsonb DEFAULT '[]'::jsonb,
    "missing_skills" jsonb DEFAULT '[]'::jsonb,
    "roadmap" jsonb DEFAULT '[]'::jsonb,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "lr_user_idx" ON "learning_recommendations" ("user_id")`,
  `CREATE INDEX IF NOT EXISTS "lr_resume_idx" ON "learning_recommendations" ("resume_id")`,
  `CREATE TABLE IF NOT EXISTS "analysis_reports" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "analysis_id" uuid NOT NULL REFERENCES "resume_analyses"("id") ON DELETE cascade,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
    "report_path" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "reports_analysis_idx" ON "analysis_reports" ("analysis_id")`,
  `CREATE TABLE IF NOT EXISTS "reported_issues" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid REFERENCES "users"("id") ON DELETE set null,
    "subject" varchar(200) NOT NULL,
    "message" text NOT NULL,
    "status" varchar(30) DEFAULT 'open' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
];

const globalForSchema = globalThis as typeof globalThis & {
  __resumeAiSchemaPromise?: Promise<void>;
};

export async function ensureSchema(): Promise<void> {
  if (!globalForSchema.__resumeAiSchemaPromise) {
    globalForSchema.__resumeAiSchemaPromise = (async () => {
      for (const statement of SCHEMA_STATEMENTS) {
        await db.execute(sql.raw(statement));
      }
    })().catch((error) => {
      globalForSchema.__resumeAiSchemaPromise = undefined;
      throw error;
    });
  }
  await globalForSchema.__resumeAiSchemaPromise;
}
