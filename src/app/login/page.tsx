"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrainCircuit, Mail, Lock, ArrowRight } from "lucide-react";
import { Button, Input, Label, Alert } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed.");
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
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">Welcome back</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight text-white">
            Pick up where you left off.
          </h1>
          <p className="mt-4 max-w-md text-lg text-slate-300">
            Your resume insights, job matches, and career plan are waiting for you.
          </p>
          <div className="mt-10 space-y-4">
            {[
              "Track your resume score over time",
              "See which jobs fit you best",
              "Get a clear skill-building roadmap",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 text-slate-200">
                <div className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                <span className="text-sm">{item}</span>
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

          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Sign in</h2>
          <p className="mt-2 text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold text-[#3B5BDB] hover:underline">
              Create one
            </Link>
          </p>

          {error && <div className="mt-6"><Alert tone="error">{error}</Alert></div>}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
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
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link href="/forgot-password" className="mb-1.5 text-xs font-medium text-[#3B5BDB] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pl-10"
                />
              </div>
            </div>
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Sign in <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <p className="font-semibold text-slate-700">Demo accounts</p>
            <p className="mt-1">Admin: <span className="font-mono">admin@resumeai.com</span> / <span className="font-mono">Admin@123</span></p>
            <p className="mt-1 text-slate-500">Or create a new candidate account.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
