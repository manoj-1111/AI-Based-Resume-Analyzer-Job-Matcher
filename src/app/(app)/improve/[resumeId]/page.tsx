"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  Copy,
  Check,
  AlertTriangle,
  Lightbulb,
  FileText,
  ListChecks,
  Wand2,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader, Button, Badge, Alert, Skeleton, PageHeader } from "@/components/ui";

type ImprovementData = {
  resumeId: string;
  candidateName: string | null;
  targetRole: string;
  summary: { original: string | null; suggested: string; note: string };
  bullets: Array<{ role: string; original: string; suggested: string; note: string }>;
  skills: { current: string[]; recommended: string[]; note: string };
  projects: Array<{ name: string; original: string; suggested: string; note: string }>;
  grammar: string[];
  keywords: { missingHighValue: string[]; tips: string[] };
  formatting: string[];
  disclaimer: string;
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }
  return (
    <button
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function SuggestionBlock({
  title,
  original,
  suggested,
  note,
  approved,
  onApprove,
}: {
  title: string;
  original: string | null;
  suggested: string;
  note: string;
  approved: boolean;
  onApprove: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <div className="flex items-center gap-2">
          <CopyButton text={suggested} />
          <button
            onClick={onApprove}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              approved
                ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {approved ? "Approved" : "Mark reviewed"}
          </button>
        </div>
      </div>
      {original && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Original</p>
          <p className="rounded-lg bg-white p-3 text-sm text-slate-600 ring-1 ring-slate-200">{original}</p>
        </div>
      )}
      <div className="mt-3">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#3B5BDB]">Suggested</p>
        <p className="rounded-lg bg-indigo-50/60 p-3 text-sm text-slate-800 ring-1 ring-indigo-100">{suggested}</p>
      </div>
      <p className="mt-3 flex items-start gap-2 text-xs text-amber-800">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
        <span>{note}</span>
      </p>
    </div>
  );
}

export default function ImproveResumePage() {
  const params = useParams<{ resumeId: string }>();
  const resumeId = params.resumeId;
  const [data, setData] = useState<ImprovementData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approved, setApproved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/improve/${resumeId}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load suggestions");
        setData(json);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load suggestions");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [resumeId]);

  function toggleApprove(key: string) {
    setApproved((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  if (loading) {
    return <div className="space-y-6"><Skeleton className="h-8 w-72" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  }

  if (error || !data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-rose-600">{error || "Could not load suggestions"}</p>
        <Link href={`/resumes/${resumeId}`} className="mt-4 inline-block"><Button variant="secondary">Back to resume</Button></Link>
      </Card>
    );
  }

  const approvedCount = Object.values(approved).filter(Boolean).length;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href={`/resumes/${resumeId}`} className="inline-flex items-center gap-1 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to resume
        </Link>
      </div>

      <PageHeader
        title="Resume Improvement Studio"
        description={`Personalized suggestions for ${data.candidateName || "your resume"} targeting ${data.targetRole}.`}
        action={
          <div className="rounded-xl bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
            <span className="font-semibold">{approvedCount}</span> suggestion{approvedCount === 1 ? "" : "s"} reviewed
          </div>
        }
      />

      <Alert tone="warning" title="Review before using">
        {data.disclaimer}
      </Alert>

      {/* Summary */}
      <Card>
        <CardHeader
          title="Professional Summary"
          description="A clearer, more targeted summary based on your resume content."
        />
        <SuggestionBlock
          title="Suggested summary"
          original={data.summary.original}
          suggested={data.summary.suggested}
          note={data.summary.note}
          approved={!!approved["summary"]}
          onApprove={() => toggleApprove("summary")}
        />
      </Card>

      {/* Bullets */}
      <Card>
        <CardHeader
          title="Experience Bullet Improvements"
          description="Stronger, action-oriented bullet points. Replace any placeholders with your real metrics."
        />
        {data.bullets.length > 0 ? (
          <div className="space-y-4">
            {data.bullets.map((b, i) => (
              <SuggestionBlock
                key={i}
                title={b.role}
                original={b.original}
                suggested={b.suggested}
                note={b.note}
                approved={!!approved[`bullet-${i}`]}
                onApprove={() => toggleApprove(`bullet-${i}`)}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No experience bullets were detected to improve. Add experience entries with bullet points first.</p>
        )}
      </Card>

      {/* Skills */}
      <Card>
        <CardHeader title="Technical Skill Recommendations" description="Skills to consider adding based on your matched jobs." />
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-3 text-sm font-medium text-slate-800">Current skills</p>
            <div className="flex flex-wrap gap-2">
              {data.skills.current.length > 0 ? data.skills.current.map((s) => <Badge key={s} tone="blue">{s}</Badge>) : <span className="text-sm text-slate-400">None detected</span>}
            </div>
          </div>
          <div>
            <p className="mb-3 text-sm font-medium text-slate-800">Recommended to add (if true for you)</p>
            <div className="flex flex-wrap gap-2">
              {data.skills.recommended.length > 0 ? data.skills.recommended.map((s) => <Badge key={s} tone="amber">{s}</Badge>) : <span className="text-sm text-slate-400">No major gaps found</span>}
            </div>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>{data.skills.note}</span>
        </p>
      </Card>

      {/* Projects */}
      <Card>
        <CardHeader title="Project Description Improvements" description="Make your projects clearer and more impact-focused." />
        {data.projects.length > 0 ? (
          <div className="space-y-4">
            {data.projects.map((p, i) => (
              <SuggestionBlock
                key={i}
                title={p.name}
                original={p.original}
                suggested={p.suggested}
                note={p.note}
                approved={!!approved[`project-${i}`]}
                onApprove={() => toggleApprove(`project-${i}`)}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No projects detected. Consider adding 2-3 projects with technologies and outcomes.</p>
        )}
      </Card>

      {/* Keywords & Grammar & Formatting */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Keyword Optimization" description="Improve discoverability for your target roles." />
          {data.keywords.missingHighValue.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-sm font-medium text-slate-800">High-value missing keywords</p>
              <div className="flex flex-wrap gap-2">
                {data.keywords.missingHighValue.map((k) => <Badge key={k} tone="red">{k}</Badge>)}
              </div>
            </div>
          )}
          <ul className="space-y-3">
            {data.keywords.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#3B5BDB]" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Grammar & Readability" description="Rule-based writing and clarity suggestions." />
          <ul className="space-y-3">
            {data.grammar.map((g, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                <span>{g}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader title="Formatting Recommendations" description="Structural improvements for clarity and ATS readiness." />
        <ul className="space-y-3">
          {data.formatting.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
              <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href={`/resumes/${resumeId}`}>
          <Button variant="secondary"><ArrowLeft className="h-4 w-4" /> Back to Resume Analysis</Button>
        </Link>
        <Link href={`/recommendations?resumeId=${resumeId}`}>
          <Button variant="outline"><Wand2 className="h-4 w-4" /> Match with Jobs</Button>
        </Link>
      </div>
    </div>
  );
}
