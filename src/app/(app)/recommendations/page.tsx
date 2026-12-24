"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Target,
  Sparkles,
  ArrowRight,
  Building2,
  MapPin,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Loader2,
  Filter,
  Search,
} from "lucide-react";
import { Card, CardHeader, Button, Select, Badge, Alert, Skeleton, ScoreBar, EmptyState, PageHeader, Input } from "@/components/ui";

type ResumeOption = { id: string; fileName: string; candidateName: string | null };
type Match = {
  jobId: string;
  title: string;
  company: string;
  location: string;
  experienceLevel: string;
  category: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: string[];
  relevantExperience: string[];
  skillGapPercent: number;
  recommendations: string[];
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

function RecommendationsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialResumeId = searchParams.get("resumeId") || "";
  const initialJobId = searchParams.get("jobId") || "";

  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [resumeId, setResumeId] = useState(initialResumeId);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("score");
  const [filterLevel, setFilterLevel] = useState("all");
  const [expandedJobId, setExpandedJobId] = useState<string | null>(initialJobId || null);

  useEffect(() => {
    async function loadResumes() {
      try {
        const [resumesRes, savedRes] = await Promise.all([fetch("/api/resumes"), fetch("/api/saved-jobs")]);
        const resumesData = await resumesRes.json();
        const savedData = await savedRes.json();
        const r = (resumesData.resumes || []).map((x: { id: string; fileName: string; candidateName: string | null }) => ({ id: x.id, fileName: x.fileName, candidateName: x.candidateName }));
        setResumes(r);
        if (!resumeId && r.length > 0) setResumeId(r[0].id);
        const saved = new Set<string>((savedData.savedJobs || []).map((s: { jobId: string }) => s.jobId));
        setSavedJobIds(saved);
      } finally {
        setLoading(false);
      }
    }
    loadResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMatches = useCallback(async (rid: string) => {
    if (!rid) return;
    try {
      const res = await fetch(`/api/matching/${rid}`);
      const data = await res.json();
      if (res.ok) setMatches(data.matches || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (resumeId) loadMatches(resumeId);
  }, [resumeId, loadMatches]);

  async function runMatching() {
    if (!resumeId) return;
    setMatching(true);
    setError("");
    try {
      const res = await fetch(`/api/matching/${resumeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Matching failed");
      setMatches(data.matches || []);
      // refresh URL
      router.replace(`/recommendations?resumeId=${resumeId}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Matching failed");
    } finally {
      setMatching(false);
    }
  }

  async function toggleSave(jobId: string) {
    const res = await fetch("/api/saved-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    const data = await res.json();
    if (res.ok) {
      setSavedJobIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(jobId);
        else next.delete(jobId);
        return next;
      });
    }
  }

  async function trackApplication(jobId: string) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, resumeId: resumeId || null, status: "Interested" }),
    });
    if (res.ok) alert("Added to application tracker.");
    else {
      const data = await res.json();
      alert(data.error || "Could not add application.");
    }
  }

  const filtered = matches
    .filter((m) => {
      const q = search.toLowerCase();
      const matchesSearch = !q || m.title.toLowerCase().includes(q) || m.company.toLowerCase().includes(q) || (m.matchedSkills || []).some((s) => s.toLowerCase().includes(q));
      const matchesLevel = filterLevel === "all" || m.experienceLevel === filterLevel;
      return matchesSearch && matchesLevel;
    })
    .sort((a, b) => {
      if (sortBy === "score") return b.matchScore - a.matchScore;
      if (sortBy === "gap") return a.skillGapPercent - b.skillGapPercent;
      return a.title.localeCompare(b.title);
    });

  const levels = ["all", ...Array.from(new Set(matches.map((m) => m.experienceLevel)))];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Job Matches & Recommendations"
        description="See how your resume matches available jobs, with explainable scores and skill gaps."
        action={
          <Button onClick={runMatching} loading={matching} disabled={!resumeId}>
            <Sparkles className="h-4 w-4" /> {matches.length > 0 ? "Re-run Matching" : "Run Matching"}
          </Button>
        }
      />

      {error && <Alert tone="error">{error}</Alert>}

      <Card className="p-4">
        <div className="grid gap-4 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Resume</label>
            {loading ? <Skeleton className="h-10" /> : (
              <Select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                <option value="">Select a resume</option>
                {resumes.map((r) => <option key={r.id} value={r.id}>{r.candidateName || r.fileName}</option>)}
              </Select>
            )}
          </div>
          <div className="lg:col-span-1">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search jobs..." className="pl-10" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Experience Level</label>
            <Select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
              {levels.map((l) => <option key={l} value={l}>{l === "all" ? "All levels" : l}</option>)}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Sort by</label>
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="score">Best match</option>
              <option value="gap">Lowest skill gap</option>
              <option value="title">Title</option>
            </Select>
          </div>
        </div>
      </Card>

      {!resumeId ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="Select a resume"
          description="Choose a resume to see job match recommendations."
          action={<Link href="/resumes/upload"><Button variant="secondary">Upload a resume</Button></Link>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title={matches.length === 0 ? "No matches yet" : "No matches for your filters"}
          description={matches.length === 0 ? "Run matching to compare your resume against available job descriptions." : "Try adjusting your search or filters."}
          action={matches.length === 0 ? <Button onClick={runMatching} loading={matching}><Sparkles className="h-4 w-4" /> Run Matching</Button> : undefined}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => {
            const expanded = expandedJobId === m.jobId;
            const scoreTone = m.matchScore >= 80 ? "green" : m.matchScore >= 60 ? "amber" : "red";
            return (
              <Card key={m.jobId} className={`p-5 transition ${expanded ? "border-indigo-200" : ""}`}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold ${
                      scoreTone === "green" ? "bg-emerald-50 text-emerald-700" : scoreTone === "amber" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"
                    }`}>
                      {m.matchScore}%
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-slate-900">{m.title}</h3>
                        <Badge tone="slate">{m.experienceLevel}</Badge>
                        {m.category && <Badge tone="blue">{m.category}</Badge>}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                        <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{m.company}</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{m.location}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {m.matchedSkills.slice(0, 5).map((s) => <Badge key={s} tone="green">{s}</Badge>)}
                        {m.missingSkills.slice(0, 3).map((s) => <Badge key={s} tone="red">{s}</Badge>)}
                        {(m.matchedSkills.length + m.missingSkills.length) > 8 && (
                          <Badge tone="slate">+{m.matchedSkills.length + m.missingSkills.length - 8} more</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      onClick={() => toggleSave(m.jobId)}
                      className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      title={savedJobIds.has(m.jobId) ? "Unsave job" : "Save job"}
                    >
                      {savedJobIds.has(m.jobId) ? <BookmarkCheck className="h-4 w-4 text-[#3B5BDB]" /> : <Bookmark className="h-4 w-4" />}
                    </button>
                    <Button variant="outline" size="sm" onClick={() => trackApplication(m.jobId)}>
                      <Briefcase className="h-4 w-4" /> Track
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setExpandedJobId(expanded ? null : m.jobId)}>
                      {expanded ? "Hide details" : "View details"}
                    </Button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-6 border-t border-slate-100 pt-6">
                    <div className="grid gap-8 lg:grid-cols-2">
                      <div className="space-y-4">
                        <ScoreBar label="Required Skills" score={m.breakdown.requiredSkills.score} />
                        <ScoreBar label="Preferred Skills" score={m.breakdown.preferredSkills.score} />
                        <ScoreBar label="Experience Relevance" score={m.breakdown.experience.score} />
                        <ScoreBar label="Education Relevance" score={m.breakdown.education.score} />
                        <ScoreBar label="Keywords / TF-IDF" score={m.breakdown.keywords.score} />
                        <ScoreBar label="Formatting" score={m.breakdown.formatting.score} />
                        <div className="pt-2 text-xs text-slate-500">
                          <p>TF-IDF similarity: {m.tfidfSimilarity.toFixed(1)}% · Semantic overlap: {m.semanticSimilarity.toFixed(1)}%</p>
                          <p className="mt-1">Skill gap: {m.skillGapPercent}%</p>
                        </div>
                      </div>
                      <div className="space-y-5">
                        <div>
                          <p className="mb-2 text-sm font-medium text-slate-800">Matched skills</p>
                          <div className="flex flex-wrap gap-2">
                            {m.matchedSkills.length ? m.matchedSkills.map((s) => <Badge key={s} tone="green">{s}</Badge>) : <span className="text-sm text-slate-400">None</span>}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-sm font-medium text-slate-800">Missing skills</p>
                          <div className="flex flex-wrap gap-2">
                            {m.missingSkills.length ? m.missingSkills.map((s) => <Badge key={s} tone="red">{s}</Badge>) : <span className="text-sm text-slate-400">None</span>}
                          </div>
                        </div>
                        {m.partialSkills.length > 0 && (
                          <div>
                            <p className="mb-2 text-sm font-medium text-slate-800">Partially matched</p>
                            <div className="flex flex-wrap gap-2">
                              {m.partialSkills.map((s) => <Badge key={s} tone="amber">{s}</Badge>)}
                            </div>
                          </div>
                        )}
                        <div>
                          <p className="mb-2 text-sm font-medium text-slate-800">Recommendations</p>
                          <ul className="space-y-2">
                            {m.recommendations.map((r, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="flex flex-wrap gap-3 pt-2">
                          <Link href={`/jobs/${m.jobId}`}>
                            <Button variant="outline" size="sm">Open Job</Button>
                          </Link>
                          <Link href={`/skill-gap?resumeId=${resumeId}&jobId=${m.jobId}`}>
                            <Button variant="outline" size="sm">Skill Gap for this Job</Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function RecommendationsPage() {
  return (
    <Suspense fallback={<div className="space-y-6"><Skeleton className="h-8 w-64" /><Skeleton className="h-64" /></div>}>
      <RecommendationsContent />
    </Suspense>
  );
}
