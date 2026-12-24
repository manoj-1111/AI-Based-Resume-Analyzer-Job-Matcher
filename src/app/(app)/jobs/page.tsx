"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Plus,
  MapPin,
  Building2,
  Search,
  Sparkles,
  X,
  Loader2,
  Trash2,
  Edit3,
  ChevronRight,
  Filter,
} from "lucide-react";
import { Card, CardHeader, Button, Input, Textarea, Label, Badge, Select, EmptyState, PageHeader, Alert, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/utils";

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
  source: string;
  isSample: boolean;
  createdAt: string;
};

const emptyForm = {
  title: "",
  company: "",
  location: "",
  experienceLevel: "Mid",
  category: "General",
  description: "",
  requiredSkills: "",
  preferredSkills: "",
  educationRequirement: "",
};

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterLocation, setFilterLocation] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterLevel, setFilterLevel] = useState("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadJobs() {
    setLoading(true);
    try {
      const res = await fetch("/api/jobs");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load jobs");
      setJobs(data.jobs || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load jobs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobs();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  }

  function openEdit(job: Job) {
    setEditingId(job.id);
    setForm({
      title: job.title,
      company: job.company,
      location: job.location,
      experienceLevel: job.experienceLevel,
      category: job.category || "General",
      description: job.description,
      requiredSkills: (job.requiredSkills || []).join(", "),
      preferredSkills: (job.preferredSkills || []).join(", "),
      educationRequirement: job.educationRequirement || "",
    });
    setFormError("");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        company: form.company,
        location: form.location || "Remote",
        experienceLevel: form.experienceLevel,
        category: form.category,
        description: form.description,
        requiredSkills: form.requiredSkills.split(",").map((s) => s.trim()).filter(Boolean),
        preferredSkills: form.preferredSkills.split(",").map((s) => s.trim()).filter(Boolean),
        educationRequirement: form.educationRequirement || null,
      };
      const url = editingId ? `/api/jobs/${editingId}` : "/api/jobs";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save job");
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadJobs();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Failed to save job");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this job description?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: "DELETE" });
      if (res.ok) setJobs((prev) => prev.filter((j) => j.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  const locations = ["all", ...Array.from(new Set(jobs.map((j) => j.location)))];
  const categories = ["all", ...Array.from(new Set(jobs.map((j) => j.category || "General")))];
  const levels = ["all", ...Array.from(new Set(jobs.map((j) => j.experienceLevel)))];

  const filtered = jobs.filter((j) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.description.toLowerCase().includes(q) ||
      (j.requiredSkills || []).some((s) => s.toLowerCase().includes(q));
    const matchesLocation = filterLocation === "all" || j.location === filterLocation;
    const matchesCategory = filterCategory === "all" || (j.category || "General") === filterCategory;
    const matchesLevel = filterLevel === "all" || j.experienceLevel === filterLevel;
    return matchesSearch && matchesLocation && matchesCategory && matchesLevel;
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Job Descriptions"
        description="Browse sample roles or add your own job description to analyze and match against your resume."
        action={
          <div className="flex flex-wrap gap-3">
            <Link href="/jobs/compare">
              <Button variant="outline">Compare Jobs</Button>
            </Link>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Job Description
            </Button>
          </div>
        }
      />

      {error && <Alert tone="error">{error}</Alert>}

      {/* Add/Edit form */}
      {showForm && (
        <Card className="border-indigo-100">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">{editingId ? "Edit Job Description" : "Add Job Description"}</h3>
              <p className="mt-1 text-sm text-slate-500">Paste a job description and we&apos;ll extract required skills, keywords, and requirements automatically.</p>
            </div>
            <button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" />
            </button>
          </div>

          {formError && <div className="mb-4"><Alert tone="error">{formError}</Alert></div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <Label htmlFor="title">Job Title *</Label>
                <Input id="title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Frontend Developer" />
              </div>
              <div>
                <Label htmlFor="company">Company *</Label>
                <Input id="company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="e.g. Acme Inc." />
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <Input id="location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Remote / Bengaluru, India" />
              </div>
              <div>
                <Label htmlFor="level">Experience Level</Label>
                <Select id="level" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}>
                  <option value="Entry">Entry</option>
                  <option value="Mid">Mid</option>
                  <option value="Senior">Senior</option>
                  <option value="Lead">Lead</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="category">Category</Label>
                <Select id="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="General">General</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Data">Data</option>
                  <option value="DevOps">DevOps</option>
                  <option value="Design">Design</option>
                  <option value="Product">Product</option>
                  <option value="Marketing">Marketing</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="education">Education Requirement (optional)</Label>
                <Input id="education" value={form.educationRequirement} onChange={(e) => setForm({ ...form, educationRequirement: e.target.value })} placeholder="e.g. Bachelor's in Computer Science" />
              </div>
            </div>
            <div>
              <Label htmlFor="description">Job Description *</Label>
              <Textarea id="description" required rows={8} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Paste the full job description here..." />
              <p className="mt-1.5 text-xs text-slate-500">Tip: Include responsibilities and requirements sections for better skill extraction.</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <Label htmlFor="required">Required Skills (optional, comma-separated)</Label>
                <Input id="required" value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} placeholder="e.g. Python, SQL, React" />
                <p className="mt-1.5 text-xs text-slate-500">Leave blank to auto-extract from the description.</p>
              </div>
              <div>
                <Label htmlFor="preferred">Preferred Skills (optional, comma-separated)</Label>
                <Input id="preferred" value={form.preferredSkills} onChange={(e) => setForm({ ...form, preferredSkills: e.target.value })} placeholder="e.g. Docker, AWS" />
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={saving}>
                <Sparkles className="h-4 w-4" /> {editingId ? "Update Job" : "Save & Analyze Job"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, company, or skill..." className="pl-10" />
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="min-w-[160px]">
              <Select value={filterLocation} onChange={(e) => setFilterLocation(e.target.value)}>
                {locations.map((l) => <option key={l} value={l}>{l === "all" ? "All locations" : l}</option>)}
              </Select>
            </div>
            <div className="min-w-[160px]">
              <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                {categories.map((c) => <option key={c} value={c}>{c === "all" ? "All categories" : c}</option>)}
              </Select>
            </div>
            <div className="min-w-[140px]">
              <Select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                {levels.map((l) => <option key={l} value={l}>{l === "all" ? "All levels" : l}</option>)}
              </Select>
            </div>
          </div>
        </div>
      </Card>

      {/* Job list */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-52" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No jobs found"
          description="Try adjusting your filters or add a new job description."
          action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Job Description</Button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((job) => (
            <Card key={job.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-900">{job.title}</h3>
                    {job.isSample && <Badge tone="blue">Sample</Badge>}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{job.company}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>
                  </div>
                </div>
                <Badge tone="slate">{job.experienceLevel}</Badge>
              </div>

              <p className="mt-3 line-clamp-3 text-sm text-slate-600">{job.description}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {(job.requiredSkills || []).slice(0, 6).map((s) => (
                  <Badge key={s} tone="purple">{s}</Badge>
                ))}
                {(job.requiredSkills || []).length > 6 && (
                  <Badge tone="slate">+{(job.requiredSkills || []).length - 6}</Badge>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <Link href={`/jobs/${job.id}`}>
                  <Button variant="secondary" size="sm">
                    View details <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href={`/recommendations?jobId=${job.id}`}>
                  <Button variant="outline" size="sm">Match resume</Button>
                </Link>
                {!job.isSample && (
                  <>
                    <button onClick={() => openEdit(job)} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Edit">
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(job.id)} disabled={deletingId === job.id} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50" title="Delete">
                      {deletingId === job.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
