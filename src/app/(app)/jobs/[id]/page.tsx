"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Building2, MapPin, Target, Bookmark, BookmarkCheck, Briefcase, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Card, CardHeader, Button, Badge, Select, Alert, Skeleton, ScoreRing, ScoreBar, PageHeader } from "@/components/ui";

type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  experienceLevel: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities: string[];
  keywords: string[];
  educationRequirement: string | null;
  category: string;
};

type ResumeOption = { id: string; fileName: string; candidateName: string | null };

type MatchResult = {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: string[];
  relevantExperience: string[];
  skillGapPercent: number;
  recommendations: string[];
  breakdown: {
    requiredSkills: { score: number; weight: number; evidence: string[]; issues: string[] };
    preferredSkills: { score: number; weight: number; evidence: string[]; issues: string[] };
    experience: { score: number; weight: number; evidence: string[]; issues: string[] };
    education: { score: number; weight: number; evidence: string[]; issues: string[] };
    keywords: { score: number; weight: number; evidence: string[]; issues: string[]; matched: string[]; missing: string[] };
    formatting: { score: number; weight: number; evidence: string[]; issues: string[] };
    overallFormula: string;
  };
  tfidfSimilarity: number;
  semanticSimilarity: number;
};

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;
  const [job, setJob] = useState<Job | null>(null);
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");
  const [matchError, setMatchError] = useState("");
  const [saved, setSaved] = useState(false);
  const [savingJob, setSavingJob] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [jobRes, resumesRes, savedRes] = await Promise.all([
          fetch(`/api/jobs/${jobId}`),
          fetch("/api/resumes"),
          fetch("/api/saved-jobs"),
        ]);
        const jobData = await jobRes.json();
        const resumesData = await resumesRes.json();
        const savedData = await savedRes.json();
        if (!jobRes.ok) throw new Error(jobData.error || "Failed to load job");
        setJob(jobData.job);
        const r = (resumesData.resumes || []).map((x: { id: string; fileName: string; candidateName: string | null }) => ({ id: x.id, fileName: x.fileName, candidateName: x.candidateName }));
        setResumes(r);
        if (r.length > 0) setSelectedResumeId(r[0].id);
        const savedList = (savedData.savedJobs || []) as Array<{ jobId: string }>;
        setSaved(savedList.some((s) => s.jobId === jobId));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load job");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [jobId]);

  async function runMatch() {
    if (!selectedResumeId) return;
    setMatching(true);
    setMatchError("");
    try {
      const res = await fetch(`/api/matching/${selectedResumeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Matching failed");
      const found = (data.matches || [])[0] || null;
      setMatch(found);
    } catch (e: unknown) {
      setMatchError(e instanceof Error ? e.message : "Matching failed");
    } finally {
      setMatching(false);
    }
  }

  async function toggleSave() {
    setSavingJob(true);
    try {
      const res = await fetch("/api/saved-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const data = await res.json();
      if (res.ok) setSaved(Boolean(data.saved));
    } finally {
      setSavingJob(false);
    }
  }

  async function trackApplication() {
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, resumeId: selectedResumeId || null, status: "Interested" }),
      });
      if (res.ok) {
        alert("Job added to your application tracker.");
      } else {
        const data = await res.json();
        alert(data.error || "Could not add application.");
      }
    } catch {
      alert("Could not add application.");
    }
  }

  if (loading) {
    return <div className="space-y-6"><Skeleton className="h-8 w-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  }

  if (error || !job) {
    return (
      <Card className="p-8 text-center">
        <p className="text-rose-600">{error || "Job not found"}</p>
        <Link href="/jobs" className="mt-4 inline-block"><Button variant="secondary">Back to jobs</Button></Link>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href="/jobs" className="inline-flex items-center gap-1 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> Jobs</Link>
        <span>/</span>
        <span className="text-slate-700">{job.title}</span>
      </div>

      <PageHeader
        title={job.title}
        description={`${job.company} · ${job.location} · ${job.experienceLevel}`}
        action={
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={toggleSave} loading={savingJob}>
              {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {saved ? "Saved" : "Save Job"}
            </Button>
            <Button variant="secondary" onClick={trackApplication}>
              <Briefcase className="h-4 w-4" /> Track Application
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Job Description" description="Full role details." />
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge tone="blue">{job.category}</Badge>
            <Badge tone="slate">{job.experienceLevel}</Badge>
          </div>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{job.description}</div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Match with a Resume" description="Select a resume to calculate compatibility." />
            {resumes.length === 0 ? (
              <div className="text-sm text-slate-500">
                No resumes uploaded yet. <Link href="/resumes/upload" className="text-[#3B5BDB] underline">Upload one</Link>.
              </div>
            ) : (
              <div className="space-y-4">
                <Select value={selectedResumeId} onChange={(e) => setSelectedResumeId(e.target.value)}>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>{r.candidateName || r.fileName}</option>
                  ))}
                </Select>
                <Button onClick={runMatch} loading={matching} className="w-full">
                  <Target className="h-4 w-4" /> Calculate Match
                </Button>
              </div>
            )}
            {matchError && <div className="mt-4"><Alert tone="error">{matchError}</Alert></div>}
          </Card>

          <Card>
            <CardHeader title="Required Skills" />
            <div className="flex flex-wrap gap-2">
              {(job.requiredSkills || []).length > 0 ? job.requiredSkills.map((s) => <Badge key={s} tone="purple">{s}</Badge>) : <span className="text-sm text-slate-400">None specified</span>}
            </div>
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-slate-700">Preferred Skills</p>
              <div className="flex flex-wrap gap-2">
                {(job.preferredSkills || []).length > 0 ? job.preferredSkills.map((s) => <Badge key={s} tone="slate">{s}</Badge>) : <span className="text-sm text-slate-400">None specified</span>}
              </div>
            </div>
            {job.educationRequirement && (
              <div className="mt-5">
                <p className="mb-1 text-sm font-medium text-slate-700">Education</p>
                <p className="text-sm text-slate-600">{job.educationRequirement}</p>
              </div>
            )}
          </Card>
        </div>
      </div>

      {match && (
        <Card className="border-indigo-100">
          <CardHeader title="Match Result" description="Explainable breakdown of how your resume matches this job." />
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="flex flex-col items-center justify-center">
              <ScoreRing score={match.matchScore} size={160} label="Match Score" />
              <div className="mt-4 space-y-1 text-center text-sm text-slate-600">
                <p>TF-IDF similarity: <span className="font-semibold text-slate-900">{match.tfidfSimilarity.toFixed(1)}%</span></p>
                <p>Semantic overlap: <span className="font-semibold text-slate-900">{match.semanticSimilarity.toFixed(1)}%</span></p>
                <p>Skill gap: <span className="font-semibold text-slate-900">{match.skillGapPercent}%</span></p>
              </div>
            </div>
            <div className="lg:col-span-2 space-y-4">
              <ScoreBar label="Required Skills" score={match.breakdown.requiredSkills.score} />
              <ScoreBar label="Preferred Skills" score={match.breakdown.preferredSkills.score} />
              <ScoreBar label="Experience Relevance" score={match.breakdown.experience.score} />
              <ScoreBar label="Education Relevance" score={match.breakdown.education.score} />
              <ScoreBar label="Keywords / TF-IDF" score={match.breakdown.keywords.score} />
              <ScoreBar label="Formatting" score={match.breakdown.formatting.score} />
              <p className="mt-2 text-xs text-slate-500">{match.breakdown.overallFormula}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div>
              <h4 className="mb-3 font-semibold text-slate-900">Matched Skills</h4>
              <div className="flex flex-wrap gap-2">
                {match.matchedSkills.length > 0 ? match.matchedSkills.map((s) => <Badge key={s} tone="green">{s}</Badge>) : <span className="text-sm text-slate-400">None</span>}
              </div>
            </div>
            <div>
              <h4 className="mb-3 font-semibold text-slate-900">Missing Skills</h4>
              <div className="flex flex-wrap gap-2">
                {match.missingSkills.length > 0 ? match.missingSkills.map((s) => <Badge key={s} tone="red">{s}</Badge>) : <span className="text-sm text-slate-400">None</span>}
              </div>
            </div>
            <div>
              <h4 className="mb-3 font-semibold text-slate-900">Partially Matched</h4>
              <div className="flex flex-wrap gap-2">
                {match.partialSkills.length > 0 ? match.partialSkills.map((s) => <Badge key={s} tone="amber">{s}</Badge>) : <span className="text-sm text-slate-400">None</span>}
              </div>
            </div>
            <div>
              <h4 className="mb-3 font-semibold text-slate-900">Relevant Experience</h4>
              {match.relevantExperience.length > 0 ? (
                <ul className="space-y-2">
                  {match.relevantExperience.map((e, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{e}
                    </li>
                  ))}
                </ul>
              ) : <span className="text-sm text-slate-400">No clearly relevant experience detected.</span>}
            </div>
          </div>

          <div className="mt-8">
            <h4 className="mb-3 font-semibold text-slate-900">Recommendations</h4>
            <div className="space-y-2">
              {match.recommendations.map((r, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
