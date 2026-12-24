"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, GitCompareArrows, Loader2 } from "lucide-react";
import { Card, CardHeader, Button, Select, Badge, Alert, Skeleton, ScoreBar, PageHeader, EmptyState } from "@/components/ui";

type Job = { id: string; title: string; company: string; location: string; experienceLevel: string; requiredSkills: string[]; preferredSkills: string[] };
type ResumeOption = { id: string; fileName: string; candidateName: string | null };
type Match = {
  jobId: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: string[];
  skillGapPercent: number;
  breakdown: {
    requiredSkills: { score: number };
    preferredSkills: { score: number };
    experience: { score: number };
    education: { score: number };
    keywords: { score: number };
    formatting: { score: number };
  };
  tfidfSimilarity: number;
  semanticSimilarity: number;
};

export default function CompareJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [resumeId, setResumeId] = useState("");
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [matches, setMatches] = useState<Record<string, Match>>({});
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [jobsRes, resumesRes] = await Promise.all([fetch("/api/jobs"), fetch("/api/resumes")]);
        const jobsData = await jobsRes.json();
        const resumesData = await resumesRes.json();
        if (jobsRes.ok) setJobs(jobsData.jobs || []);
        if (resumesRes.ok) {
          const r = (resumesData.resumes || []).map((x: { id: string; fileName: string; candidateName: string | null }) => ({ id: x.id, fileName: x.fileName, candidateName: x.candidateName }));
          setResumes(r);
          if (r.length > 0) setResumeId(r[0].id);
        }
      } catch {
        setError("Failed to load data.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function toggleJob(jobId: string) {
    setSelectedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : prev.length >= 3 ? prev : [...prev, jobId]
    );
  }

  async function compare() {
    if (!resumeId || selectedJobIds.length < 2) return;
    setComparing(true);
    setError("");
    try {
      const results: Record<string, Match> = {};
      for (const jobId of selectedJobIds) {
        const res = await fetch(`/api/matching/${resumeId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId }),
        });
        const data = await res.json();
        if (res.ok && data.matches?.[0]) {
          results[jobId] = data.matches[0];
        }
      }
      setMatches(results);
    } catch {
      setError("Comparison failed.");
    } finally {
      setComparing(false);
    }
  }

  const selectedJobs = jobs.filter((j) => selectedJobIds.includes(j.id));

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href="/jobs" className="inline-flex items-center gap-1 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> Jobs</Link>
        <span>/</span>
        <span className="text-slate-700">Compare</span>
      </div>

      <PageHeader
        title="Compare Jobs"
        description="Select a resume and up to 3 jobs to compare match scores, skills, and gaps side by side."
      />

      {error && <Alert tone="error">{error}</Alert>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="1. Choose Resume" />
          {loading ? <Skeleton className="h-10" /> : resumes.length === 0 ? (
            <p className="text-sm text-slate-500">No resumes uploaded. <Link href="/resumes/upload" className="text-[#3B5BDB] underline">Upload one</Link>.</p>
          ) : (
            <Select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
              {resumes.map((r) => <option key={r.id} value={r.id}>{r.candidateName || r.fileName}</option>)}
            </Select>
          )}

          <div className="mt-6">
            <CardHeader title="2. Select Jobs (2-3)" description={`${selectedJobIds.length}/3 selected`} />
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {jobs.map((job) => {
                const checked = selectedJobIds.includes(job.id);
                return (
                  <label key={job.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${checked ? "border-indigo-200 bg-indigo-50/50" : "border-slate-100 hover:bg-slate-50"}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleJob(job.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-[#3B5BDB]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{job.title}</p>
                      <p className="truncate text-xs text-slate-500">{job.company}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <Button className="mt-5 w-full" onClick={compare} loading={comparing} disabled={!resumeId || selectedJobIds.length < 2}>
            <GitCompareArrows className="h-4 w-4" /> Compare Selected Jobs
          </Button>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          {Object.keys(matches).length === 0 ? (
            <EmptyState
              icon={<GitCompareArrows className="h-6 w-6" />}
              title="No comparison yet"
              description="Pick a resume and at least 2 jobs, then click Compare."
            />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {selectedJobs.map((job) => {
                  const m = matches[job.id];
                  if (!m) return null;
                  return (
                    <Card key={job.id} className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{job.company}</p>
                      <h3 className="mt-1 text-lg font-semibold text-slate-900">{job.title}</h3>
                      <p className="mt-1 text-sm text-slate-500">{job.location}</p>
                      <div className="mt-4 flex items-end gap-2">
                        <span className="text-4xl font-bold text-slate-900">{m.matchScore}</span>
                        <span className="mb-1 text-sm text-slate-500">/ 100</span>
                      </div>
                      <div className="mt-4 space-y-3">
                        <ScoreBar label="Required" score={m.breakdown.requiredSkills.score} size="sm" />
                        <ScoreBar label="Preferred" score={m.breakdown.preferredSkills.score} size="sm" />
                        <ScoreBar label="Experience" score={m.breakdown.experience.score} size="sm" />
                        <ScoreBar label="Keywords" score={m.breakdown.keywords.score} size="sm" />
                      </div>
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="text-xs text-slate-500">Skill gap: <span className="font-semibold text-slate-800">{m.skillGapPercent}%</span></p>
                        <p className="text-xs text-slate-500">TF-IDF: <span className="font-semibold text-slate-800">{m.tfidfSimilarity.toFixed(1)}%</span></p>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <Card>
                <CardHeader title="Skills Comparison" description="Matched vs missing skills across selected jobs." />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-3 pr-4 font-medium">Job</th>
                        <th className="pb-3 pr-4 font-medium">Matched</th>
                        <th className="pb-3 pr-4 font-medium">Missing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedJobs.map((job) => {
                        const m = matches[job.id];
                        if (!m) return null;
                        return (
                          <tr key={job.id} className="align-top">
                            <td className="py-4 pr-4">
                              <p className="font-medium text-slate-900">{job.title}</p>
                              <p className="text-xs text-slate-500">{job.company}</p>
                            </td>
                            <td className="py-4 pr-4">
                              <div className="flex flex-wrap gap-1.5">
                                {m.matchedSkills.length ? m.matchedSkills.slice(0, 8).map((s) => <Badge key={s} tone="green">{s}</Badge>) : <span className="text-slate-400">None</span>}
                              </div>
                            </td>
                            <td className="py-4 pr-4">
                              <div className="flex flex-wrap gap-1.5">
                                {m.missingSkills.length ? m.missingSkills.slice(0, 8).map((s) => <Badge key={s} tone="red">{s}</Badge>) : <span className="text-slate-400">None</span>}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
