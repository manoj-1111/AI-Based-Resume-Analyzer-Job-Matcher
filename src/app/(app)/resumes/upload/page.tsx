"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Upload,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Trash2,
  FileUp,
} from "lucide-react";
import { Button, Card, CardHeader, Badge, EmptyState, PageHeader, Alert, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/utils";

type ResumeRow = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
  candidateName: string | null;
  skillCount: number;
  latestAnalysis: { id: string; overallScore: number; atsScore: number; createdAt: string } | null;
};

type UploadResult = {
  id: string;
  fileName: string;
  parsed: {
    fullName: string | null;
    email: string | null;
    phone: string | null;
    skills: string[];
    education: Array<{ degree: string; institution: string }>;
    experience: Array<{ title: string; company: string }>;
  };
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ResumeUploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadResumes() {
    try {
      const res = await fetch("/api/resumes");
      const data = await res.json();
      if (res.ok) setResumes(data.resumes || []);
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    loadResumes();
  }, []);

  function validateAndSet(f: File) {
    setError("");
    setResult(null);
    const ext = f.name.toLowerCase().split(".").pop();
    if (ext !== "pdf" && ext !== "docx") {
      setError("Only PDF and DOCX files are supported.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("File is too large. Maximum size is 5MB.");
      return;
    }
    if (f.size === 0) {
      setError("The selected file is empty.");
      return;
    }
    setFile(f);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) validateAndSet(f);
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setError("");
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", file);

      // Use XHR for progress
      const data = await new Promise<{ ok: boolean; status: number; body: Record<string, unknown> }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/resumes/upload");
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        };
        xhr.onload = () => {
          try {
            const body = JSON.parse(xhr.responseText);
            resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, body });
          } catch {
            reject(new Error("Invalid server response"));
          }
        };
        xhr.onerror = () => reject(new Error("Network error"));
        xhr.send(formData);
      });

      if (!data.ok) {
        setError((data.body.error as string) || "Upload failed.");
        return;
      }

      const resume = data.body.resume as UploadResult;
      setResult(resume);
      setFile(null);
      setProgress(100);
      await loadResumes();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this resume and all its analyses? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/resumes/${id}`, { method: "DELETE" });
      if (res.ok) {
        setResumes((prev) => prev.filter((r) => r.id !== id));
        if (result?.id === id) setResult(null);
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Upload Resume"
        description="Upload a PDF or DOCX resume. We'll extract your details and prepare it for analysis."
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Resume file"
            description="Supported formats: PDF, DOCX. Maximum size: 5MB."
          />

          {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => !file && inputRef.current?.click()}
            className={`relative flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
              dragOver
                ? "border-[#3B5BDB] bg-indigo-50/50"
                : file
                ? "border-emerald-300 bg-emerald-50/30"
                : "border-slate-300 bg-slate-50/50 hover:border-[#3B5BDB] hover:bg-indigo-50/30"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) validateAndSet(f);
                e.target.value = "";
              }}
            />
            {file ? (
              <div className="flex flex-col items-center">
                <div className="rounded-2xl bg-white p-4 text-[#3B5BDB] shadow-sm ring-1 ring-slate-200">
                  <FileText className="h-8 w-8" />
                </div>
                <p className="mt-4 font-semibold text-slate-900">{file.name}</p>
                <p className="mt-1 text-sm text-slate-500">{formatBytes(file.size)}</p>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setProgress(0); }}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-rose-600 hover:underline"
                >
                  <X className="h-4 w-4" /> Remove file
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="rounded-2xl bg-white p-4 text-[#3B5BDB] shadow-sm ring-1 ring-slate-200">
                  <FileUp className="h-8 w-8" />
                </div>
                <p className="mt-4 text-base font-semibold text-slate-900">
                  Drag & drop your resume here
                </p>
                <p className="mt-1 text-sm text-slate-500">or click to browse files</p>
                <p className="mt-4 text-xs text-slate-400">PDF or DOCX · up to 5MB</p>
              </div>
            )}
          </div>

          {uploading && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="text-slate-600">Uploading and parsing...</span>
                <span className="font-medium text-slate-800">{progress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-[#3B5BDB] transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button onClick={handleUpload} disabled={!file || uploading} loading={uploading}>
              <Upload className="h-4 w-4" />
              {uploading ? "Processing..." : "Upload & Parse Resume"}
            </Button>
            {file && !uploading && (
              <Button variant="outline" onClick={() => { setFile(null); setError(""); }}>
                Cancel
              </Button>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="What we extract" description="From your uploaded resume." />
          <ul className="space-y-3 text-sm text-slate-600">
            {[
              "Contact information (name, email, phone, location)",
              "Professional summary",
              "Technical & soft skills",
              "Education history",
              "Work experience & impact bullets",
              "Projects and technologies",
              "Certifications & achievements",
              "Languages and links",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-xl bg-amber-50 p-4 text-xs text-amber-900 ring-1 ring-amber-200">
            <p className="font-semibold">Privacy note</p>
            <p className="mt-1">We never invent resume details. If something can&apos;t be found, it will be marked as &quot;Not found&quot;. You can delete your resume anytime.</p>
          </div>
        </Card>
      </div>

      {/* Result */}
      {result && (
        <Card className="border-emerald-200 bg-emerald-50/30">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Resume parsed successfully</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {result.fileName} was uploaded and analyzed for structure.
                </p>
                <div className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                  <p><span className="text-slate-500">Name:</span> <span className="font-medium text-slate-800">{result.parsed.fullName || "Not found"}</span></p>
                  <p><span className="text-slate-500">Email:</span> <span className="font-medium text-slate-800">{result.parsed.email || "Not found"}</span></p>
                  <p><span className="text-slate-500">Phone:</span> <span className="font-medium text-slate-800">{result.parsed.phone || "Not found"}</span></p>
                  <p><span className="text-slate-500">Skills detected:</span> <span className="font-medium text-slate-800">{result.parsed.skills.length}</span></p>
                </div>
                {result.parsed.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {result.parsed.skills.slice(0, 10).map((s) => (
                      <Badge key={s} tone="blue">{s}</Badge>
                    ))}
                    {result.parsed.skills.length > 10 && (
                      <Badge tone="slate">+{result.parsed.skills.length - 10} more</Badge>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="flex shrink-0 gap-3">
              <Link href={`/resumes/${result.id}`}>
                <Button>
                  View & Analyze <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Existing resumes */}
      <Card>
        <CardHeader title="Your Resumes" description="Manage uploaded resumes and run analyses." />
        {loadingList ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}
          </div>
        ) : resumes.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No resumes uploaded yet"
            description="Upload your first resume to get an ATS score and job match insights."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-3 pr-4 font-medium">Resume</th>
                  <th className="pb-3 pr-4 font-medium">Skills</th>
                  <th className="pb-3 pr-4 font-medium">Latest Score</th>
                  <th className="pb-3 pr-4 font-medium">Uploaded</th>
                  <th className="pb-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resumes.map((r) => (
                  <tr key={r.id} className="align-middle">
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{r.candidateName || r.fileName}</p>
                          <p className="text-xs text-slate-500">{r.fileName} · {formatBytes(r.fileSize)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 pr-4 text-slate-600">{r.skillCount} detected</td>
                    <td className="py-4 pr-4">
                      {r.latestAnalysis ? (
                        <div className="flex items-center gap-2">
                          <Badge tone={r.latestAnalysis.overallScore >= 80 ? "green" : r.latestAnalysis.overallScore >= 60 ? "amber" : "red"}>
                            {r.latestAnalysis.overallScore}/100
                          </Badge>
                          <span className="text-xs text-slate-500">ATS {r.latestAnalysis.atsScore}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not analyzed</span>
                      )}
                    </td>
                    <td className="py-4 pr-4 text-slate-500">{formatDate(r.createdAt)}</td>
                    <td className="py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/resumes/${r.id}`}>
                          <Button variant="secondary" size="sm">Open</Button>
                        </Link>
                        <button
                          onClick={() => handleDelete(r.id)}
                          disabled={deletingId === r.id}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          title="Delete resume"
                        >
                          {deletingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
