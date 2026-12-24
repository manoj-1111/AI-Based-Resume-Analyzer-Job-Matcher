"use client";

import { useEffect, useState } from "react";
import { User, Mail, MapPin, Briefcase, Lock, Save } from "lucide-react";
import { Card, CardHeader, Button, Input, Label, Alert, Skeleton, PageHeader, Badge } from "@/components/ui";

type Profile = {
  id: string;
  name: string;
  email: string;
  role: string;
  location: string | null;
  headline: string | null;
  createdAt: string;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", location: "", headline: "" });

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState("");
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (res.ok && data.user) {
          setProfile(data.user);
          setForm({
            name: data.user.name || "",
            location: data.user.location || "",
            headline: data.user.headline || "",
          });
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          location: form.location || null,
          headline: form.headline || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");
      setProfile(data.user);
      setMessage("Profile updated successfully.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError("");
    setPwMessage("");
    if (pwForm.newPassword !== pwForm.confirm) {
      setPwError("New passwords do not match.");
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to change password");
      setPwMessage("Password updated successfully.");
      setPwForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (e: unknown) {
      setPwError(e instanceof Error ? e.message : "Failed to change password");
    } finally {
      setPwSaving(false);
    }
  }

  if (loading) {
    return <div className="space-y-6"><Skeleton className="h-8 w-64" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Profile Settings"
        description="Manage your account information and security."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Personal Information" description="Update your profile details." />
          {message && <div className="mb-4"><Alert tone="success">{message}</Alert></div>}
          {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}
          <form onSubmit={saveProfile} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <Label htmlFor="name">Full name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="pl-10" required />
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input id="email" value={profile?.email || ""} disabled className="pl-10 bg-slate-50" />
                </div>
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input id="location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="pl-10" placeholder="e.g. Bengaluru, India" />
                </div>
              </div>
              <div>
                <Label htmlFor="headline">Professional headline</Label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input id="headline" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} className="pl-10" placeholder="e.g. Frontend Developer" />
                </div>
              </div>
            </div>
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Account" description="Your account details." />
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-slate-500">Role</p>
              <div className="mt-1">
                <Badge tone={profile?.role === "admin" ? "purple" : "blue"}>
                  {profile?.role === "admin" ? "Administrator" : "Candidate"}
                </Badge>
              </div>
            </div>
            <div>
              <p className="text-slate-500">Member since</p>
              <p className="mt-1 font-medium text-slate-900">
                {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Data & privacy</p>
              <p className="mt-1">You can delete your uploaded resumes (and their analyses) from the Upload Resume page. This removes the stored file and associated analysis records.</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="max-w-2xl">
        <CardHeader title="Change Password" description="Update your password to keep your account secure." />
        {pwMessage && <div className="mb-4"><Alert tone="success">{pwMessage}</Alert></div>}
        {pwError && <div className="mb-4"><Alert tone="error">{pwError}</Alert></div>}
        <form onSubmit={changePassword} className="space-y-5">
          <div>
            <Label htmlFor="currentPassword">Current password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input id="currentPassword" type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className="pl-10" />
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <Label htmlFor="newPassword">New password</Label>
              <Input id="newPassword" type="password" required minLength={8} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} placeholder="At least 8 characters" />
            </div>
            <div>
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input id="confirmPassword" type="password" required minLength={8} value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} placeholder="Re-enter new password" />
            </div>
          </div>
          <Button type="submit" loading={pwSaving} variant="secondary">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}
