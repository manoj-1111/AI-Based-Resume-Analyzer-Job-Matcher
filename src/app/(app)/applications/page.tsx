"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Edit3, X, Briefcase, Calendar, Loader2 } from "lucide-react";
import { Card, CardHeader, Button, Input, Select, Textarea, Label, Badge, EmptyState, PageHeader, Alert, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/utils";

type Application = {
  id: string;
  jobId: string;
  resumeId: string | null;
  status: string;
  appliedDate: string | null;
  interviewDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  jobTitle: string;
  company: string;
  location: string;
  resumeFileName: string | null;
};

type JobOption = { id: string; title: string; company: string };
type ResumeOption = { id: string; fileName: string; candidateName: string | null };

const STATUSES = ["Interested", "Applied", "Shortlisted", "Interview", "Selected", "Rejected"] as const;

const STATUS_TONE: Record<string, "slate" | "blue" | "amber" | "green" | "red" | "purple"> = {
  Interested: "slate",
  Applied: "blue",
  Shortlisted: "purple",
  Interview: "amber",
  Selected: "green",
  Rejected: "red",
};

const emptyForm = {
  jobId: "",
  resumeId: "",
  status: "Interested" as (typeof STATUSES)[number],
  appliedDate: "",
  interviewDate: "",
  notes: "",
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [appsRes, jobsRes, resumesRes] = await Promise.all([
        fetch("/api/applications"),
        fetch("/api/jobs"),
        fetch("/api/resumes"),
      ]);
      const appsData = await appsRes.json();
      const jobsData = await jobsRes.json();
      const resumesData = await resumesRes.json();
      if (appsRes.ok) setApplications(appsData.applications || []);
      if (jobsRes.ok) setJobs((jobsData.jobs || []).map((j: { id: string; title: string; company: string }) => ({ id: j.id, title: j.title, company: j.company })));
      if (resumesRes.ok) setResumes((resumesData.resumes || []).map((r: { id: string; fileName: string; candidateName: string | null }) => ({ id: r.id, fileName: r.fileName, candidateName: r.candidateName })));
    } catch {
      setError("Failed to load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyForm, jobId: jobs[0]?.id || "", resumeId: resumes[0]?.id || "" });
    setFormError("");
    setShowForm(true);
  }

  function openEdit(app: Application) {
    setEditingId(app.id);
    setForm({
      jobId: app.jobId,
      resumeId: app.resumeId || "",
      status: (app.status as (typeof STATUSES)[number]) || "Interested",
      appliedDate: app.appliedDate ? String(app.appliedDate).slice(0, 10) : "",
      interviewDate: app.interviewDate ? String(app.interviewDate).slice(0, 10) : "",
      notes: app.notes || "",
    });
    setFormError("");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        jobId: form.jobId,
        resumeId: form.resumeId || null,
        status: form.status,
        appliedDate: form.appliedDate || null,
        interviewDate: form.interviewDate || null,
        notes: form.notes || null,
      };
      const url = editingId ? `/api/applications/${editingId}` : "/api/applications";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save application");
      setShowForm(false);
      setEditingId(null);
      await load();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Failed to save application");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this application record?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
      if (res.ok) setApplications((prev) => prev.filter((a) => a.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  async function quickStatusUpdate(id: string, status: string) {
    const res = await fetch(`/api/applications/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    }
  }

  const filtered = applications.filter((a) => filterStatus === "all" || a.status === filterStatus);

  const stats = {
    total: applications.length,
    applied: applications.filter((a) => a.status === "Applied").length,
    interview: applications.filter((a) => a.status === "Interview").length,
    selected: applications.filter((a) => a.status === "Selected").length,
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Application Tracker"
        description="Track every job you save, apply to, and interview for."
        action={
          <Button onClick={openCreate} disabled={jobs.length === 0}>
            <Plus className="h-4 w-4" /> Add Application
          </Button>
        }
      />

      {error && <Alert tone="error">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Total tracked</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Applied</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">{stats.applied}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Interviews</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{stats.interview}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Selected</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{stats.selected}</p>
        </Card>
      </div>

      {showForm && (
        <Card className="border-indigo-100">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">{editingId ? "Edit Application" : "Add Application"}</h3>
              <p className="mt-1 text-sm text-slate-500">Track your progress for a job.</p>
            </div>
            <button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>
          {formError && <div className="mb-4"><Alert tone="error">{formError}</Alert></div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <Label htmlFor="jobId">Job *</Label>
                <Select id="jobId" required value={form.jobId} onChange={(e) => setForm({ ...form, jobId: e.target.value })} disabled={!!editingId}>
                  <option value="">Select a job</option>
                  {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="resumeId">Resume (optional)</Label>
                <Select id="resumeId" value={form.resumeId} onChange={(e) => setForm({ ...form, resumeId: e.target.value })}>
                  <option value="">No resume linked</option>
                  {resumes.map((r) => <option key={r.id} value={r.id}>{r.candidateName || r.fileName}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select id="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as (typeof STATUSES)[number] })}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="appliedDate">Applied Date</Label>
                <Input id="appliedDate" type="date" value={form.appliedDate} onChange={(e) => setForm({ ...form, appliedDate: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="interviewDate">Interview Date</Label>
                <Input id="interviewDate" type="date" value={form.interviewDate} onChange={(e) => setForm({ ...form, interviewDate: e.target.value })} />
              </div>
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Add notes (contact person, next steps, etc.)" />
            </div>
            <div className="flex gap-3">
              <Button type="submit" loading={saving}>{editingId ? "Update Application" : "Save Application"}</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Applications</h3>
            <p className="text-sm text-slate-500">Update status as you progress.</p>
          </div>
          <div className="w-full sm:w-48">
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="all">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="No applications found"
            description={jobs.length === 0 ? "Add a job description first, then track your application." : "Add an application to start tracking your job search."}
            action={jobs.length > 0 ? <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Application</Button> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-3 pr-4 font-medium">Job</th>
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  <th className="pb-3 pr-4 font-medium">Applied</th>
                  <th className="pb-3 pr-4 font-medium">Interview</th>
                  <th className="pb-3 pr-4 font-medium">Notes</th>
                  <th className="pb-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((app) => (
                  <tr key={app.id} className="align-top">
                    <td className="py-4 pr-4">
                      <p className="font-medium text-slate-900">{app.jobTitle}</p>
                      <p className="text-xs text-slate-500">{app.company} · {app.location}</p>
                      {app.resumeFileName && <p className="mt-1 text-xs text-slate-400">Resume: {app.resumeFileName}</p>}
                    </td>
                    <td className="py-4 pr-4">
                      <div className="flex flex-col gap-2">
                        <Badge tone={STATUS_TONE[app.status] || "slate"}>{app.status}</Badge>
                        <select
                          value={app.status}
                          onChange={(e) => quickStatusUpdate(app.id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </td>
                    <td className="py-4 pr-4 text-slate-600">{formatDate(app.appliedDate)}</td>
                    <td className="py-4 pr-4 text-slate-600">{formatDate(app.interviewDate)}</td>
                    <td className="py-4 pr-4 max-w-[240px]">
                      <p className="truncate text-slate-600">{app.notes || "—"}</p>
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(app)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Edit">
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(app.id)} disabled={deletingId === app.id} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50" title="Delete">
                          {deletingId === app.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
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
