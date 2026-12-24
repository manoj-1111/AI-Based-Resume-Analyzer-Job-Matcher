"use client";

import { useEffect, useState } from "react";
import { Shield, Users, Briefcase, FileText, BarChart3, Trash2, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Card, CardHeader, Button, Badge, Alert, Skeleton, PageHeader, Select, EmptyState } from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/utils";

type Stats = { users: number; resumes: number; jobs: number; matches: number; applications: number; analyses: number };
type AdminUser = { id: string; name: string; email: string; role: string; location: string | null; headline: string | null; createdAt: string };
type Issue = { id: string; userId: string | null; subject: string; message: string; status: string; createdAt: string };

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [statsRes, usersRes, issuesRes] = await Promise.all([
        fetch("/api/admin/stats"),
        fetch("/api/admin/users"),
        fetch("/api/issues"),
      ]);
      const statsData = await statsRes.json();
      const usersData = await usersRes.json();
      const issuesData = await issuesRes.json();

      if (statsRes.status === 403 || usersRes.status === 403) {
        setError("You do not have permission to access the admin dashboard.");
        return;
      }
      if (!statsRes.ok) throw new Error(statsData.error || "Failed to load admin stats");
      setStats(statsData.stats);
      setUsers(usersData.users || []);
      setIssues(issuesData.issues || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load admin dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function changeRole(userId: string, role: "candidate" | "admin") {
    setBusyId(userId);
    setActionError("");
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update role");
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Failed to update role");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteUser(userId: string) {
    if (!confirm("Delete this user and all their data? This cannot be undone.")) return;
    setBusyId(userId);
    setActionError("");
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete user");
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Failed to delete user");
    } finally {
      setBusyId(null);
    }
  }

  async function updateIssueStatus(id: string, status: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/issues/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setIssues((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
      }
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <div className="space-y-6"><Skeleton className="h-8 w-64" /><div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div><Skeleton className="h-72" /></div>;
  }

  if (error) {
    return (
      <Card className="p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-4 text-lg font-semibold text-slate-900">Access denied or error</h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin Dashboard"
        description="Monitor platform activity, manage users, and review reported issues."
      />

      {actionError && <Alert tone="error">{actionError}</Alert>}

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Users</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.users}</p>
              </div>
              <Users className="h-5 w-5 text-[#3B5BDB]" />
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Resumes</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.resumes}</p>
              </div>
              <FileText className="h-5 w-5 text-violet-600" />
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Jobs</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.jobs}</p>
              </div>
              <Briefcase className="h-5 w-5 text-emerald-600" />
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Analyses</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.analyses}</p>
              </div>
              <BarChart3 className="h-5 w-5 text-amber-600" />
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Matches</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.matches}</p>
              </div>
              <CheckCircle2 className="h-5 w-5 text-cyan-600" />
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Applications</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.applications}</p>
              </div>
              <Shield className="h-5 w-5 text-rose-500" />
            </div>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader title="User Management" description="View users and manage roles." />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-3 pr-4 font-medium">User</th>
                <th className="pb-3 pr-4 font-medium">Role</th>
                <th className="pb-3 pr-4 font-medium">Location</th>
                <th className="pb-3 pr-4 font-medium">Joined</th>
                <th className="pb-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-4 pr-4">
                    <p className="font-medium text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-2">
                      <Badge tone={u.role === "admin" ? "purple" : "blue"}>{u.role}</Badge>
                      <select
                        value={u.role}
                        onChange={(e) => changeRole(u.id, e.target.value as "candidate" | "admin")}
                        disabled={busyId === u.id}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                      >
                        <option value="candidate">candidate</option>
                        <option value="admin">admin</option>
                      </select>
                    </div>
                  </td>
                  <td className="py-4 pr-4 text-slate-600">{u.location || "—"}</td>
                  <td className="py-4 pr-4 text-slate-600">{formatDate(u.createdAt)}</td>
                  <td className="py-4 text-right">
                    <button
                      onClick={() => deleteUser(u.id)}
                      disabled={busyId === u.id}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      title="Delete user"
                    >
                      {busyId === u.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title="Reported Issues" description="Review and update issue status." />
        {issues.length === 0 ? (
          <EmptyState icon={<Shield className="h-6 w-6" />} title="No reported issues" description="Issues reported by users will appear here." />
        ) : (
          <div className="space-y-3">
            {issues.map((issue) => (
              <div key={issue.id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{issue.subject}</p>
                      <Badge tone={issue.status === "resolved" ? "green" : issue.status === "in_review" ? "amber" : "slate"}>
                        {issue.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{issue.message}</p>
                    <p className="mt-2 text-xs text-slate-400">{formatDateTime(issue.createdAt)}</p>
                  </div>
                  <div className="w-40">
                    <Select value={issue.status} onChange={(e) => updateIssueStatus(issue.id, e.target.value)}>
                      <option value="open">open</option>
                      <option value="in_review">in_review</option>
                      <option value="resolved">resolved</option>
                    </Select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
