import Link from "next/link";
import {
  BrainCircuit,
  ArrowRight,
  Upload,
  Target,
  Sparkles,
  BarChart3,
  Shield,
  CheckCircle2,
  FileSearch,
  TrendingUp,
  Briefcase,
  Star,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const features = [
  {
    icon: FileSearch,
    title: "Smart Resume Parsing",
    description:
      "Upload a PDF or DOCX and automatically extract skills, experience, education, projects, and more — no manual entry.",
    color: "bg-blue-50 text-[#3B5BDB]",
  },
  {
    icon: BarChart3,
    title: "ATS Readiness Score",
    description:
      "Get an explainable ATS-readiness score with category breakdowns so you know exactly what to improve.",
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: Target,
    title: "Job Match Intelligence",
    description:
      "Compare your resume against job descriptions using TF-IDF and semantic similarity to see real match scores.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: TrendingUp,
    title: "Skill Gap Roadmap",
    description:
      "Discover missing skills for your target role and get a personalized learning roadmap to close the gap.",
    color: "bg-amber-50 text-amber-600",
  },
  {
    icon: Sparkles,
    title: "Resume Improvement Tips",
    description:
      "Receive actionable, rule-based suggestions to strengthen your summary, bullets, keywords, and formatting.",
    color: "bg-rose-50 text-rose-600",
  },
  {
    icon: Briefcase,
    title: "Application Tracker",
    description:
      "Save jobs, track application status, and manage your job search from one organized dashboard.",
    color: "bg-cyan-50 text-cyan-700",
  },
];

const steps = [
  {
    number: "01",
    title: "Upload your resume",
    description: "Drop in your PDF or DOCX. We extract the key details automatically.",
  },
  {
    number: "02",
    title: "Get your analysis",
    description: "See your ATS readiness, skill profile, and clear improvement suggestions.",
  },
  {
    number: "03",
    title: "Match & apply smarter",
    description: "Compare against real job descriptions and focus on the roles you fit best.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B5BDB] to-[#7C3AED] text-white shadow-md">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">ResumeAI</span>
              <span className="ml-2 hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-700 sm:inline-flex">
                Beta
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#3B5BDB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2f4fc2]"
              >
                Go to Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3B5BDB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2f4fc2]"
                >
                  Get started <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-120px] h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-indigo-200/40 blur-3xl" />
          <div className="absolute right-[10%] top-[120px] h-[300px] w-[300px] rounded-full bg-violet-200/40 blur-3xl" />
          <div className="absolute left-[5%] top-[200px] h-[250px] w-[250px] rounded-full bg-blue-100/60 blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-16 pt-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-8 lg:px-8 lg:pb-24 lg:pt-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-4 py-1.5 text-sm font-medium text-indigo-700 shadow-sm">
              <Sparkles className="h-4 w-4" />
              AI-powered career intelligence
            </div>
            <h1 className="mt-6 text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Your resume,{" "}
              <span className="gradient-text">analyzed smarter.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              Upload your resume, uncover what recruiters and ATS systems look for, match with the right jobs, and get a clear plan to improve — all in one place.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={user ? "/dashboard" : "/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3B5BDB] px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-[#2f4fc2]"
              >
                {user ? "Open Dashboard" : "Analyze my resume"}
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-3.5 text-base font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                See how it works
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Free to use
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                PDF & DOCX support
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Explainable scoring
              </span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl shadow-slate-200/60">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Resume Analysis</p>
                  <p className="text-xs text-slate-500">john_resume.pdf</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  Analysis complete
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-4">
                <div className="col-span-1 flex flex-col items-center justify-center rounded-xl bg-slate-50 p-4">
                  <div className="relative flex h-24 w-24 items-center justify-center">
                    <svg width="96" height="96" className="-rotate-90">
                      <circle cx="48" cy="48" r="40" fill="none" stroke="#E2E8F0" strokeWidth="8" />
                      <circle cx="48" cy="48" r="40" fill="none" stroke="#3B5BDB" strokeWidth="8" strokeDasharray="251.2" strokeDashoffset="50.24" strokeLinecap="round" />
                    </svg>
                    <div className="absolute text-center">
                      <p className="text-2xl font-bold text-slate-900">80</p>
                      <p className="text-[9px] uppercase tracking-wider text-slate-500">Overall</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs font-medium text-slate-600">ATS Ready</p>
                </div>
                <div className="col-span-2 space-y-3 rounded-xl bg-slate-50 p-4">
                  {[
                    { label: "Skills", score: 88, color: "bg-emerald-500" },
                    { label: "Experience", score: 74, color: "bg-amber-500" },
                    { label: "Education", score: 82, color: "bg-emerald-500" },
                    { label: "Formatting", score: 76, color: "bg-amber-500" },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-slate-600">{item.label}</span>
                        <span className="font-semibold text-slate-800">{item.score}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200">
                        <div className={`h-1.5 rounded-full ${item.color}`} style={{ width: `${item.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-lg bg-white p-2 text-[#3B5BDB] shadow-sm">
                    <Target className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900">Top match: Python Developer</p>
                      <span className="text-sm font-bold text-[#3B5BDB]">85%</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Missing: Docker, AWS, Kubernetes
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">12 skills detected</p>
                  <p className="text-xs text-slate-500">from your resume</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-slate-200/70 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#3B5BDB]">Features</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to land the right role
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              From resume parsing to job matching and skill development — built to give you clear, actionable guidance.
            </p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-slate-200 bg-[#FBFCFF] p-6 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-100"
                >
                  <div className={`inline-flex rounded-xl p-3 ${feature.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#3B5BDB]">How it works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                From upload to offer-ready in three steps
              </h2>
              <p className="mt-4 text-lg text-slate-600">
                No guesswork. ResumeAI breaks down your resume, compares it to real job requirements, and tells you what to do next.
              </p>
              <div className="mt-10 space-y-6">
                {steps.map((step) => (
                  <div key={step.number} className="flex gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#111827] text-sm font-bold text-white">
                      {step.number}
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50">
              <p className="text-sm font-semibold text-slate-900">What you&apos;ll get</p>
              <div className="mt-5 space-y-4">
                {[
                  "Overall resume quality score with category breakdown",
                  "ATS-readiness estimate with actionable fixes",
                  "Matched & missing skills for each job",
                  "TF-IDF + semantic similarity match score",
                  "Personalized learning roadmap",
                  "Downloadable PDF analysis report",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                    <span className="text-sm text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6 rounded-xl bg-slate-50 p-4">
                <div className="flex items-center gap-1 text-amber-500">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  &ldquo;Built to be practical, explainable, and genuinely useful for job seekers.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#111827] via-[#1E293B] to-[#312E81] px-8 py-14 text-center shadow-2xl sm:px-14">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-300">Ready to improve your chances?</p>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Turn your resume into a clear, job-ready story.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-slate-300">
            Upload your resume, see your score, and get a personalized plan in minutes.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={user ? "/dashboard" : "/register"}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-base font-semibold text-[#111827] transition hover:bg-slate-100"
            >
              {user ? "Go to Dashboard" : "Create free account"}
              <ArrowRight className="h-5 w-5" />
            </Link>
            {!user && (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-7 py-3.5 text-base font-semibold text-white transition hover:bg-white/10"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-[#3B5BDB]" />
            <span className="font-semibold text-slate-700">ResumeAI</span>
            <span className="text-slate-400">· AI-Based Resume Analyzer & Job Matcher</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Shield className="h-4 w-4" />
              Your data stays private
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
