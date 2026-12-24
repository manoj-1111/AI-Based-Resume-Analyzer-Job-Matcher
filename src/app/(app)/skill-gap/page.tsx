"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { TrendingUp, Target, BookOpen, CheckCircle2, XCircle, ArrowRight, Sparkles, Loader2 } from "lucide-react";
import { Card, CardHeader, Button, Select, Badge, Alert, Skeleton, EmptyState, PageHeader, ScoreRing, Input } from "@/components/ui";

type ResumeOption = { id: string; fileName: string; candidateName: string | null };
type JobOption = { id: string; title: string; company: string };

type GapData = {
  targetRole: string;
  jobTitle: string | null;
  jobCompany: string | null;
  requiredSkills: string[];
  existingSkills: string[];
  missingSkills: string[];
  extraSkills: string[];
  gapPercent: number;
  readinessScore: number;
  priority: string[];
  summary: string;
};

type RoadmapStep = { phase: string; title: string; description: string; skills: string[]; resources: string[] };
type RoadmapData = { targetRole: string; existingSkills: string[]; missingSkills: string[]; roadmap: RoadmapStep[]; summary: string };

function SkillGapContent() {
  const searchParams = useSearchParams();
  const initialResumeId = searchParams.get("resumeId") || "";
  const initialJobId = searchParams.get("jobId") || "";

  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [resumeId, setResumeId] = useState(initialResumeId);
  const [jobId, setJobId] = useState(initialJobId);
  const [targetRole, setTargetRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [gap, setGap] = useState<GapData | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [resumesRes, jobsRes] = await Promise.all([fetch("/api/resumes"), fetch("/api/jobs")]);
        const resumesData = await resumesRes.json();
        const jobsData = await jobsRes.json();
        const r = (resumesData.resumes || []).map((x: { id: string; fileName: string; candidateName: string | null }) => ({ id: x.id, fileName: x.fileName, candidateName: x.candidateName }));
        const j = (jobsData.jobs || []).map((x: { id: string; title: string; company: string }) => ({ id: x.id, title: x.title, company: x.company }));
        setResumes(r);
        setJobs(j);
        if (!resumeId && r.length > 0) setResumeId(r[0].id);
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function analyze() {
    if (!resumeId) return;
    setAnalyzing(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (jobId) params.set("jobId", jobId);
      if (targetRole) params.set("targetRole", targetRole);
      const qs = params.toString() ? `?${params.toString()}` : "";

      const [gapRes, roadmapRes] = await Promise.all([
        fetch(`/api/skills/gap/${resumeId}${qs}`),
        fetch(`/api/skills/recommendations/${resumeId}${qs}`),
      ]);
      const gapData = await gapRes.json();
      const roadmapData = await roadmapRes.json();
      if (!gapRes.ok) throw new Error(gapData.error || "Failed to analyze skill gap");
      if (!roadmapRes.ok) throw new Error(roadmapData.error || "Failed to generate roadmap");
      setGap(gapData);
      setRoadmap(roadmapData);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to analyze skill gap");
    } finally {
      setAnalyzing(false);
    }
  }

  useEffect(() => {
    if (resumeId && !loading) {
      analyze();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId, loading]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Skill Gap Analysis"
        description="Compare your current skills against a target role and get a personalized learning roadmap."
      />

      {error && <Alert tone="error">{error}</Alert>}

      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Resume</label>
            {loading ? <Skeleton className="h-10" /> : (
              <Select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                <option value="">Select a resume</option>
                {resumes.map((r) => <option key={r.id} value={r.id}>{r.candidateName || r.fileName}</option>)}
              </Select>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Target Job (optional)</label>
            <Select value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">Use target role instead</option>
              {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Target Role (optional)</label>
            <Input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g. Machine Learning Engineer" />
          </div>
          <div className="flex items-end">
            <Button onClick={analyze} loading={analyzing} disabled={!resumeId} className="w-full">
              <TrendingUp className="h-4 w-4" /> Analyze Gap
            </Button>
          </div>
        </div>
      </Card>

      {!resumeId ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="Select a resume"
          description="Choose a resume to see your skill gaps and learning roadmap."
          action={<Link href="/resumes/upload"><Button variant="secondary">Upload a resume</Button></Link>}
        />
      ) : analyzing && !gap ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : gap ? (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="flex flex-col items-center justify-center text-center">
              <ScoreRing score={gap.readinessScore} size={150} label="Role Readiness" />
              <p className="mt-4 text-sm text-slate-600">
                Target: <span className="font-semibold text-slate-900">{gap.targetRole}</span>
              </p>
              {gap.jobCompany && <p className="text-xs text-slate-500">{gap.jobCompany}</p>}
              <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">{gap.gapPercent}%</span> skill gap · {gap.existingSkills.length}/{gap.requiredSkills.length} key skills covered
              </div>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader title="Gap Summary" description={gap.summary} />
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Skills you have ({gap.existingSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {gap.existingSkills.length > 0 ? gap.existingSkills.map((s) => <Badge key={s} tone="green">{s}</Badge>) : <span className="text-sm text-slate-400">None detected for this role</span>}
                  </div>
                </div>
                <div>
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-rose-700">
                    <XCircle className="h-4 w-4" /> Skills to build ({gap.missingSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {gap.missingSkills.length > 0 ? gap.missingSkills.map((s) => <Badge key={s} tone="red">{s}</Badge>) : <span className="text-sm text-slate-400">No major gaps detected</span>}
                  </div>
                </div>
              </div>

              {gap.priority.length > 0 && (
                <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Target className="h-4 w-4 text-[#3B5BDB]" /> Prioritize these first
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {gap.priority.map((s) => <Badge key={s} tone="purple">{s}</Badge>)}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {gap.extraSkills.length > 0 && (
            <Card>
              <CardHeader title="Additional Skills You Bring" description="Skills on your resume beyond the target role's core list — useful differentiators." />
              <div className="flex flex-wrap gap-2">
                {gap.extraSkills.map((s) => <Badge key={s} tone="blue">{s}</Badge>)}
              </div>
            </Card>
          )}

          {roadmap && (
            <Card>
              <CardHeader
                title="Personalized Learning Roadmap"
                description={`A step-by-step plan to become a stronger ${roadmap.targetRole} candidate.`}
              />
              <div className="space-y-5">
                {roadmap.roadmap.map((step, index) => (
                  <div key={index} className="relative rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#111827] text-sm font-bold text-white">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#3B5BDB]">{step.phase}</p>
                        </div>
                        <h4 className="mt-1 text-base font-semibold text-slate-900">{step.title}</h4>
                        <p className="mt-1 text-sm text-slate-600">{step.description}</p>
                        {step.skills.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {step.skills.map((s) => <Badge key={s} tone="slate">{s}</Badge>)}
                          </div>
                        )}
                        {step.resources.length > 0 && (
                          <div className="mt-4 space-y-2">
                            {step.resources.map((r, i) => (
                              <div key={i} className="flex items-start gap-2 text-sm text-slate-600">
                                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                                <span>{r}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="flex flex-wrap gap-3">
            <Link href={`/recommendations?resumeId=${resumeId}`}>
              <Button variant="secondary"><Target className="h-4 w-4" /> View Job Matches</Button>
            </Link>
            <Link href={`/improve/${resumeId}`}>
              <Button variant="outline"><Sparkles className="h-4 w-4" /> Improve Resume</Button>
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function SkillGapPage() {
  return (
    <Suspense fallback={<div className="space-y-6"><Skeleton className="h-8 w-64" /><Skeleton className="h-64" /></div>}>
      <SkillGapContent />
    </Suspense>
  );
}
