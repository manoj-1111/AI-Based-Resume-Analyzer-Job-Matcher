"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  BarChart3,
  Target,
  Briefcase,
  ArrowRight,
  Upload,
  TrendingUp,
  Clock,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardHeader,
  StatCard,
  ScoreBar,
  Badge,
  EmptyState,
  Skeleton,
  PageHeader,
  Button,
} from "@/components/ui";
import { formatDate, scoreLabel } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";

type DashboardData = {
  stats: {
    resumes: number;
    analyses: number;
    matches: number;
    applications: number;
    avgScore: number;
    latestScore: number;
    bestMatch: number;
  };
  recentAnalyses: Array<{
    id: string;
    resumeId: string;
    overallScore: number;
    atsScore: number;
    skillsScore: number;
    experienceScore: number;
    educationScore: number;
    formattingScore: number;
    keywordScore: number;
    createdAt: string;
    fileName: string;
  }>;
  topMatches: Array<{
    id: string;
    jobId: string;
    resumeId: string;
    matchScore: number;
    missingSkills: string[];
    matchedSkills: string[];
    jobTitle: string;
    company: string;
    location: string;
  }>;
  recentApplications: Array<{
    id: string;
    status: string;
    appliedDate: string | null;
    updatedAt: string;
    jobTitle: string;
    company: string;
  }>;
  resumes: Array<{
    id: string;
    fileName: string;
    createdAt: string;
    candidateName: string | null;
  }>;
  topMissingSkills: Array<{ skill: string; count: number }>;
};

const STATUS_TONE: Record<string, "slate" | "blue" | "amber" | "green" | "red" | "purple"> = {
  Interested: "slate",
  Applied: "blue",
  Shortlisted: "purple",
  Interview: "amber",
  Selected: "green",
  Rejected: "red",
};

const PIE_COLORS = ["#3B5BDB", "#7C3AED", "#10B981", "#F59E0B", "#EF4444", "#06B6D4"];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/dashboard");
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load dashboard");
        setData(json);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="mt-2 h-4 w-96" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-4 text-lg font-semibold text-slate-900">Could not load dashboard</h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>Retry</Button>
      </Card>
    );
  }

  const { stats, recentAnalyses, topMatches, recentApplications, resumes, topMissingSkills } = data;

  const scoreTrend = [...recentAnalyses].reverse().map((a, i) => ({
    name: `#${i + 1}`,
    overall: a.overallScore,
    ats: a.atsScore,
    date: formatDate(a.createdAt),
  }));

  const latestAnalysis = recentAnalyses[0];
  const scoreBreakdown = latestAnalysis
    ? [
        { name: "Skills", value: latestAnalysis.skillsScore },
        { name: "Experience", value: latestAnalysis.experienceScore },
        { name: "Education", value: latestAnalysis.educationScore },
        { name: "Formatting", value: latestAnalysis.formattingScore },
        { name: "Keywords", value: latestAnalysis.keywordScore },
      ]
    : [];

  const hasData = stats.resumes > 0 || stats.analyses > 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Your resume performance, job matches, and next steps at a glance."
        action={
          <Link href="/resumes/upload">
            <Button>
              <Upload className="h-4 w-4" /> Upload Resume
            </Button>
          </Link>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Uploaded Resumes" value={stats.resumes} icon={<FileText className="h-5 w-5" />} tone="blue" sub="Total resumes stored" />
        <StatCard label="Latest ATS Score" value={stats.latestScore > 0 ? `${stats.latestScore}/100` : "—"} icon={<BarChart3 className="h-5 w-5" />} tone="purple" sub={stats.latestScore > 0 ? scoreLabel(stats.latestScore) : "Run an analysis"} />
        <StatCard label="Best Job Match" value={stats.bestMatch > 0 ? `${stats.bestMatch}%` : "—"} icon={<Target className="h-5 w-5" />} tone="green" sub={stats.matches > 0 ? `${stats.matches} match(es) computed` : "Match with jobs"} />
        <StatCard label="Applications" value={stats.applications} icon={<Briefcase className="h-5 w-5" />} tone="amber" sub="Tracked applications" />
      </div>

      {!hasData && (
        <Card className="border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-white p-3 text-[#3B5BDB] shadow-sm">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Get started in 3 minutes</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Upload your resume to get an ATS readiness score, skill analysis, and job match recommendations.
                </p>
              </div>
            </div>
            <Link href="/resumes/upload">
              <Button size="lg">
                Upload your first resume <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Charts row */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Score History"
            description="Track how your resume scores change across analyses."
          />
          {scoreTrend.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748B" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748B" }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }}
                    formatter={(value, name) => [`${value ?? 0}`, name === "overall" ? "Overall" : "ATS"]}
                    labelFormatter={(label, payload) => {
                      const items = payload as unknown as Array<{ payload?: { date?: string } }> | undefined;
                      const p = items?.[0]?.payload;
                      return p?.date || String(label);
                    }}
                  />
                  <Line type="monotone" dataKey="overall" stroke="#3B5BDB" strokeWidth={2.5} dot={{ fill: "#3B5BDB", r: 4 }} name="overall" />
                  <Line type="monotone" dataKey="ats" stroke="#7C3AED" strokeWidth={2.5} dot={{ fill: "#7C3AED", r: 4 }} name="ats" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center text-sm text-slate-500">
              No analysis history yet. Upload and analyze a resume to see trends.
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Latest Score Breakdown"
            description={latestAnalysis ? `From ${latestAnalysis.fileName}` : "No analysis yet"}
          />
          {scoreBreakdown.length > 0 ? (
            <div className="space-y-4">
              {scoreBreakdown.map((item) => (
                <ScoreBar key={item.name} label={item.name} score={item.value} />
              ))}
            </div>
          ) : (
            <div className="flex h-56 items-center justify-center text-sm text-slate-500">
              Run an analysis to see the breakdown.
            </div>
          )}
        </Card>
      </div>

      {/* Matches + Missing skills */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Top Job Matches"
            description="Your best-matching roles based on resume analysis."
            action={
              <Link href="/recommendations" className="text-sm font-medium text-[#3B5BDB] hover:underline">
                View all
              </Link>
            }
          />
          {topMatches.length > 0 ? (
            <div className="space-y-3">
              {topMatches.map((match) => (
                <Link
                  key={match.id}
                  href={`/recommendations?resumeId=${match.resumeId}&jobId=${match.jobId}`}
                  className="flex items-center gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-100 hover:bg-indigo-50/30"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-sm font-bold text-[#3B5BDB]">
                    {match.matchScore}%
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{match.jobTitle}</p>
                    <p className="truncate text-sm text-slate-500">{match.company} · {match.location}</p>
                  </div>
                  <div className="hidden sm:block">
                    {match.missingSkills.length > 0 ? (
                      <span className="text-xs text-slate-500">
                        Missing: {(match.missingSkills as string[]).slice(0, 2).join(", ")}
                        {match.missingSkills.length > 2 ? ` +${match.missingSkills.length - 2}` : ""}
                      </span>
                    ) : (
                      <Badge tone="green">Great fit</Badge>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Target className="h-6 w-6" />}
              title="No job matches yet"
              description="Upload a resume and run matching against job descriptions to see your best-fit roles."
              action={<Link href="/recommendations"><Button variant="secondary">Go to Job Matches</Button></Link>}
            />
          )}
        </Card>

        <Card>
          <CardHeader title="Most Missing Skills" description="Skills that appear most often in your gaps." />
          {topMissingSkills.length > 0 ? (
            <div className="space-y-3">
              {topMissingSkills.map((item) => (
                <div key={item.skill}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-slate-700">{item.skill}</span>
                    <span className="text-xs text-slate-500">{item.count} job{item.count > 1 ? "s" : ""}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7C3AED]"
                      style={{ width: `${Math.min(100, (item.count / Math.max(...topMissingSkills.map((s) => s.count))) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-56 flex-col items-center justify-center text-center text-sm text-slate-500">
              <TrendingUp className="mb-3 h-8 w-8 text-slate-300" />
              <p>No skill gap data yet.</p>
              <p className="mt-1 text-xs">Match your resume with jobs to see gaps.</p>
            </div>
          )}
        </Card>
      </div>

      {/* Applications + Recent resumes */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Recent Applications"
            description="Track where you stand."
            action={<Link href="/applications" className="text-sm font-medium text-[#3B5BDB] hover:underline">View all</Link>}
          />
          {recentApplications.length > 0 ? (
            <div className="space-y-3">
              {recentApplications.map((app) => (
                <div key={app.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{app.jobTitle}</p>
                    <p className="truncate text-sm text-slate-500">{app.company}</p>
                  </div>
                  <Badge tone={STATUS_TONE[app.status] || "slate"}>{app.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Briefcase className="h-6 w-6" />}
              title="No applications tracked"
              description="Save jobs and track your application progress."
              action={<Link href="/applications"><Button variant="secondary">Track applications</Button></Link>}
            />
          )}
        </Card>

        <Card>
          <CardHeader
            title="Your Resumes"
            description="Uploaded resumes ready for analysis."
            action={<Link href="/resumes/upload" className="text-sm font-medium text-[#3B5BDB] hover:underline">Upload new</Link>}
          />
          {resumes.length > 0 ? (
            <div className="space-y-3">
              {resumes.map((r) => (
                <Link
                  key={r.id}
                  href={`/resumes/${r.id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-100 hover:bg-indigo-50/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{r.candidateName || r.fileName}</p>
                      <p className="truncate text-xs text-slate-500">{r.fileName} · {formatDate(r.createdAt)}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Upload className="h-6 w-6" />}
              title="No resumes yet"
              description="Upload a PDF or DOCX resume to get started."
              action={<Link href="/resumes/upload"><Button variant="secondary">Upload resume</Button></Link>}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
