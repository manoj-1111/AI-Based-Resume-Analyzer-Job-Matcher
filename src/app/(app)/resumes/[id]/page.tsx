"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  BarChart3,
  Target,
  Download,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  Lightbulb,
  Mail,
  Phone,
  MapPin,
  Link as LinkIcon,
  Briefcase,
  GraduationCap,
  FolderKanban,
  Award,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardHeader,
  Button,
  Badge,
  ScoreRing,
  ScoreBar,
  Alert,
  Skeleton,
  PageHeader,
} from "@/components/ui";
import { formatDate, scoreLabel } from "@/lib/utils";

type ParsedResume = {
  fullName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  summary: string | null;
  skills: string[];
  softSkills: string[];
  education: Array<{ degree: string; institution: string; year: string; details: string }>;
  experience: Array<{ title: string; company: string; duration: string; bullets: string[] }>;
  projects: Array<{ name: string; description: string; technologies: string[] }>;
  certifications: string[];
  achievements: string[];
  languages: string[];
  links: string[];
};

type ScoreComponent = {
  score: number;
  weight: number;
  details: string;
  evidence: string[];
  issues: string[];
};

type Analysis = {
  id: string;
  overallScore: number;
  atsScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  formattingScore: number;
  keywordScore: number;
  suggestionsJson: string[];
  breakdownJson: {
    contact: ScoreComponent & { found: Record<string, boolean> };
    summary: ScoreComponent;
    skills: ScoreComponent & { detected: string[]; technical: string[]; soft: string[] };
    experience: ScoreComponent & { count: number };
    education: ScoreComponent & { count: number };
    projects: ScoreComponent & { count: number };
    certifications: ScoreComponent & { count: number };
    formatting: ScoreComponent & { checks: Record<string, boolean> };
    keywords: ScoreComponent & { topKeywords: string[] };
    atsReadiness: { score: number; notes: string[] };
  };
  createdAt: string;
};

type Resume = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
  extractedText: string;
  parsedJson: ParsedResume;
};

function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 80 ? "green" : score >= 60 ? "amber" : "red";
  return <Badge tone={tone}>{score}/100 · {scoreLabel(score)}</Badge>;
}

function BreakdownCard({
  title,
  icon,
  component,
  extra,
}: {
  title: string;
  icon: React.ReactNode;
  component: ScoreComponent;
  extra?: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-slate-100 p-2 text-slate-700">{icon}</div>
          <div>
            <h4 className="font-semibold text-slate-900">{title}</h4>
            <p className="text-xs text-slate-500">Weight: {(component.weight * 100).toFixed(0)}%</p>
          </div>
        </div>
        <ScoreBadge score={component.score} />
      </div>
      <p className="mt-3 text-sm text-slate-600">{component.details}</p>
      <div className="mt-3">
        <ScoreBar score={component.score} />
      </div>
      {extra && <div className="mt-4">{extra}</div>}
      {component.evidence.length > 0 && (
        <div className="mt-4 space-y-2">
          {component.evidence.map((e, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-slate-600">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>{e}</span>
            </div>
          ))}
        </div>
      )}
      {component.issues.length > 0 && (
        <div className="mt-3 space-y-2">
          {component.issues.map((e, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>{e}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default function ResumeDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const [resume, setResume] = useState<Resume | null>(null);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/resumes/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load resume");
      setResume(data.resume);
      const list = (data.analyses || []) as Analysis[];
      setAnalyses(list);
      setSelectedAnalysis((prev) => {
        if (prev) return list.find((a) => a.id === prev.id) || list[0] || null;
        return list[0] || null;
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load resume");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function runAnalysis() {
    setAnalyzing(true);
    setActionError("");
    try {
      const res = await fetch(`/api/analysis/${id}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      await load();
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  }

  async function downloadReport() {
    if (!selectedAnalysis) return;
    window.open(`/api/reports/${selectedAnalysis.id}`, "_blank");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error || !resume) {
    return (
      <Card className="p-8 text-center">
        <XCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-4 text-lg font-semibold text-slate-900">Could not load resume</h2>
        <p className="mt-2 text-sm text-slate-500">{error || "Resume not found"}</p>
        <Link href="/resumes/upload" className="mt-4 inline-block">
          <Button variant="secondary">Back to uploads</Button>
        </Link>
      </Card>
    );
  }

  const parsed = resume.parsedJson;
  const a = selectedAnalysis;
  const b = a?.breakdownJson;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href="/resumes/upload" className="inline-flex items-center gap-1 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Resumes
        </Link>
        <span>/</span>
        <span className="text-slate-700">{resume.fileName}</span>
      </div>

      <PageHeader
        title={parsed?.fullName || resume.fileName}
        description={`Uploaded ${formatDate(resume.createdAt)} · ${resume.fileType.toUpperCase()} · ${(resume.fileSize / 1024).toFixed(0)} KB`}
        action={
          <div className="flex flex-wrap gap-3">
            <Button onClick={runAnalysis} loading={analyzing}>
              <BarChart3 className="h-4 w-4" />
              {a ? "Re-run Analysis" : "Analyze Resume"}
            </Button>
            {a && (
              <Button variant="outline" onClick={downloadReport}>
                <Download className="h-4 w-4" /> Download Report
              </Button>
            )}
          </div>
        }
      />

      {actionError && <Alert tone="error">{actionError}</Alert>}

      {/* Top summary */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Extracted Profile" description="Information parsed from your resume. Missing fields are marked as Not found." />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3 text-sm">
              <p className="flex items-center gap-2 text-slate-700"><span className="font-medium text-slate-500 w-20">Name:</span> {parsed?.fullName || <span className="text-slate-400">Not found</span>}</p>
              <p className="flex items-center gap-2 text-slate-700"><Mail className="h-4 w-4 text-slate-400" /> {parsed?.email || <span className="text-slate-400">Not found</span>}</p>
              <p className="flex items-center gap-2 text-slate-700"><Phone className="h-4 w-4 text-slate-400" /> {parsed?.phone || <span className="text-slate-400">Not found</span>}</p>
              <p className="flex items-center gap-2 text-slate-700"><MapPin className="h-4 w-4 text-slate-400" /> {parsed?.location || <span className="text-slate-400">Not found</span>}</p>
            </div>
            <div className="space-y-3 text-sm">
              <p className="text-slate-500 font-medium">Links</p>
              {parsed?.links?.length ? (
                <div className="space-y-2">
                  {parsed.links.slice(0, 4).map((l) => (
                    <p key={l} className="flex items-center gap-2 truncate text-slate-700">
                      <LinkIcon className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate">{l}</span>
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400">No links found</p>
              )}
            </div>
          </div>
          {parsed?.summary && (
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Professional Summary</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{parsed.summary}</p>
            </div>
          )}
        </Card>

        <Card className="flex flex-col items-center justify-center text-center">
          {a ? (
            <>
              <ScoreRing score={a.overallScore} size={150} label="Overall Score" />
              <div className="mt-4">
                <ScoreBadge score={a.overallScore} />
              </div>
              <p className="mt-3 text-sm text-slate-500">ATS Readiness: <span className="font-semibold text-slate-800">{a.atsScore}/100</span></p>
              <p className="mt-1 text-xs text-slate-400">Analyzed {formatDate(a.createdAt)}</p>
              <div className="mt-5 flex w-full flex-col gap-2">
                <Link href={`/recommendations?resumeId=${resume.id}`} className="w-full">
                  <Button variant="secondary" className="w-full"><Target className="h-4 w-4" /> Match with Jobs</Button>
                </Link>
                <Link href={`/skill-gap?resumeId=${resume.id}`} className="w-full">
                  <Button variant="outline" className="w-full"><TrendingUp className="h-4 w-4" /> Skill Gap</Button>
                </Link>
              </div>
            </>
          ) : (
            <div className="py-6">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-[#3B5BDB]">
                <BarChart3 className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">No analysis yet</h3>
              <p className="mt-2 text-sm text-slate-500">Run an analysis to get your ATS score, skill breakdown, and recommendations.</p>
              <Button className="mt-5" onClick={runAnalysis} loading={analyzing}>
                <Sparkles className="h-4 w-4" /> Analyze Now
              </Button>
            </div>
          )}
        </Card>
      </div>

      {/* Analysis details */}
      {a && b && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Score Breakdown" description="How each category contributed to your overall score." />
              <div className="space-y-4">
                {[
                  { label: "Contact Information", score: b.contact.score },
                  { label: "Professional Summary", score: b.summary.score },
                  { label: "Skills", score: b.skills.score },
                  { label: "Experience", score: b.experience.score },
                  { label: "Education", score: b.education.score },
                  { label: "Projects", score: b.projects.score },
                  { label: "Certifications", score: b.certifications.score },
                  { label: "Formatting & Structure", score: b.formatting.score },
                  { label: "Keyword Relevance", score: b.keywords.score },
                ].map((item) => (
                  <ScoreBar key={item.label} label={item.label} score={item.score} />
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="ATS Readiness" description="Heuristic estimate based on parseability, structure, and keywords (not a real third-party ATS score)." />
              <div className="flex items-center gap-6">
                <ScoreRing score={a.atsScore} size={130} label="ATS Readiness" />
                <div className="flex-1 space-y-3">
                  {b.atsReadiness.notes.map((note, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-slate-600">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Detailed breakdown cards */}
          <div>
            <h2 className="mb-4 text-xl font-bold text-slate-900">Detailed Analysis</h2>
            <div className="grid gap-5 lg:grid-cols-2">
              <BreakdownCard title="Contact Information" icon={<Mail className="h-4 w-4" />} component={b.contact} />
              <BreakdownCard title="Professional Summary" icon={<FileText className="h-4 w-4" />} component={b.summary} />
              <BreakdownCard
                title="Skills"
                icon={<Sparkles className="h-4 w-4" />}
                component={b.skills}
                extra={
                  b.skills.detected.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {b.skills.detected.slice(0, 18).map((s) => (
                        <Badge key={s} tone="blue">{s}</Badge>
                      ))}
                      {b.skills.detected.length > 18 && <Badge tone="slate">+{b.skills.detected.length - 18} more</Badge>}
                    </div>
                  ) : null
                }
              />
              <BreakdownCard title="Experience" icon={<Briefcase className="h-4 w-4" />} component={b.experience} />
              <BreakdownCard title="Education" icon={<GraduationCap className="h-4 w-4" />} component={b.education} />
              <BreakdownCard title="Projects" icon={<FolderKanban className="h-4 w-4" />} component={b.projects} />
              <BreakdownCard title="Certifications" icon={<Award className="h-4 w-4" />} component={b.certifications} />
              <BreakdownCard
                title="Formatting & Keywords"
                icon={<BarChart3 className="h-4 w-4" />}
                component={b.formatting}
                extra={
                  <div className="space-y-2">
                    {Object.entries(b.formatting.checks).map(([k, v]) => (
                      <div key={k} className="flex items-center gap-2 text-sm">
                        {v ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                        <span className={v ? "text-slate-600" : "text-slate-500"}>{k.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}</span>
                      </div>
                    ))}
                  </div>
                }
              />
            </div>
          </div>

          {/* Suggestions */}
          <Card>
            <CardHeader
              title="Improvement Suggestions"
              description="Actionable recommendations based on your actual resume content."
              action={
                <Link href={`/improve/${resume.id}`}>
                  <Button variant="secondary" size="sm"><Lightbulb className="h-4 w-4" /> Improvement Studio</Button>
                </Link>
              }
            />
            {a.suggestionsJson && a.suggestionsJson.length > 0 ? (
              <div className="space-y-3">
                {a.suggestionsJson.map((s, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-[#3B5BDB]">
                      {i + 1}
                    </div>
                    <p className="text-sm text-slate-700">{s}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No suggestions available.</p>
            )}
          </Card>

          {/* Analysis history */}
          {analyses.length > 1 && (
            <Card>
              <CardHeader title="Analysis History" description="Previous analysis runs for this resume." />
              <div className="space-y-2">
                {analyses.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedAnalysis(item)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      selectedAnalysis?.id === item.id ? "border-indigo-200 bg-indigo-50/50" : "border-slate-100 hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">{formatDate(item.createdAt)}</p>
                      <p className="text-xs text-slate-500">Overall {item.overallScore} · ATS {item.atsScore}</p>
                    </div>
                    <Badge tone={item.overallScore >= 80 ? "green" : item.overallScore >= 60 ? "amber" : "red"}>
                      {item.overallScore}/100
                    </Badge>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {/* Raw extracted details */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Experience" description="Extracted work experience entries." />
          {parsed?.experience?.length ? (
            <div className="space-y-4">
              {parsed.experience.map((exp, i) => (
                <div key={i} className="border-l-2 border-indigo-100 pl-4">
                  <p className="font-medium text-slate-900">{exp.title}</p>
                  <p className="text-sm text-slate-500">{exp.company} · {exp.duration}</p>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {exp.bullets.slice(0, 3).map((b, j) => (
                        <li key={j} className="text-sm text-slate-600">• {b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No experience entries detected.</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Education" description="Extracted education entries." />
          {parsed?.education?.length ? (
            <div className="space-y-4">
              {parsed.education.map((edu, i) => (
                <div key={i} className="border-l-2 border-violet-100 pl-4">
                  <p className="font-medium text-slate-900">{edu.degree}</p>
                  <p className="text-sm text-slate-500">{edu.institution}</p>
                  <p className="text-xs text-slate-400">{edu.year}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No education entries detected.</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Projects" description="Extracted projects." />
          {parsed?.projects?.length ? (
            <div className="space-y-4">
              {parsed.projects.map((p, i) => (
                <div key={i} className="rounded-xl border border-slate-100 p-4">
                  <p className="font-medium text-slate-900">{p.name}</p>
                  {p.description && <p className="mt-1 text-sm text-slate-600">{p.description}</p>}
                  {p.technologies.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.technologies.map((t) => <Badge key={t} tone="slate">{t}</Badge>)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No projects detected.</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Skills & Certifications" description="Detected from your resume." />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Technical Skills</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {parsed?.skills?.length ? parsed.skills.map((s) => <Badge key={s} tone="blue">{s}</Badge>) : <span className="text-sm text-slate-400">None detected</span>}
            </div>
          </div>
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Soft Skills</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {parsed?.softSkills?.length ? parsed.softSkills.map((s) => <Badge key={s} tone="purple">{s}</Badge>) : <span className="text-sm text-slate-400">None detected</span>}
            </div>
          </div>
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Certifications</p>
            <div className="mt-2 space-y-2">
              {parsed?.certifications?.length ? parsed.certifications.map((c, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>{c}</span>
                </div>
              )) : <span className="text-sm text-slate-400">None detected</span>}
            </div>
          </div>
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Languages</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {parsed?.languages?.length ? parsed.languages.map((l) => <Badge key={l} tone="slate">{l}</Badge>) : <span className="text-sm text-slate-400">Not found</span>}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
