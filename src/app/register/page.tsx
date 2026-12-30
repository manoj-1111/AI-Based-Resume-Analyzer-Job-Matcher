"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrainCircuit, Mail, Lock, User, ArrowRight, Building2 } from "lucide-react";
import { Button, Input, Label, Alert, Select } from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"candidate" | "admin">("candidate");
  const [adminCode, setAdminCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, adminCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="hidden w-1/2 flex-col justify-between bg-[#111827] p-12 lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B5BDB] to-[#7C3AED] text-white">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-white">ResumeAI</span>
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">Start your journey</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight text-white">
            Build a resume that gets noticed.
          </h1>
          <p className="mt-4 max-w-md text-lg text-slate-300">
            Get honest, explainable feedback on your resume and see how you match real job roles.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-4">
            {[
              { label: "ATS readiness", value: "Explainable" },
              { label: "Job matching", value: "Semantic" },
              { label: "Skill gaps", value: "Actionable" },
              { label: "Reports", value: "Downloadable" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-lg font-semibold text-white">{item.value}</p>
                <p className="mt-1 text-xs text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-sm text-slate-500">© {new Date().getFullYear()} ResumeAI. Built for smarter job hunting.</p>
      </div>

      {/* Right panel */}
      <div className="flex w-full flex-col justify-center px-6 py-12 sm:px-12 lg:w-1/2 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B5BDB] to-[#7C3AED] text-white">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-slate-900">ResumeAI</span>
            </Link>
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Create your account</h2>
          <p className="mt-2 text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#3B5BDB] hover:underline">
              Sign in
            </Link>
          </p>

          {error && <div className="mt-6"><Alert tone="error">{error}</Alert></div>}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <Label htmlFor="name">Full name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="role">Account type</Label>
              <Select id="role" value={role} onChange={(e) => setRole(e.target.value as "candidate" | "admin")}>
                <option value="candidate">Candidate</option>
                <option value="admin">Administrator</option>
              </Select>
            </div>
            {role === "admin" && (
              <div>
                <Label htmlFor="adminCode">Admin signup code</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="adminCode"
                    type="password"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    placeholder="Enter admin code"
                    className="pl-10"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">Admin accounts require a valid signup code. Without it, the account will be created as a candidate.</p>
              </div>
            )}
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Create account <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-xs text-slate-500">
            By creating an account, you agree to use this tool responsibly. Your resume data is stored for your analysis and can be deleted anytime.
          </p>
        </div>
      </div>
    </div>
  );
}
