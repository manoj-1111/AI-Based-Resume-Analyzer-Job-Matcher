"use client";

import Link from "next/link";
import { useState } from "react";
import { BrainCircuit, Mail, ArrowLeft } from "lucide-react";
import { Button, Input, Label, Alert } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; resetUrl?: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }
      setResult(data);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F8FC] px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B5BDB] to-[#7C3AED] text-white">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-slate-900">ResumeAI</span>
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Reset your password</h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter your email and we&apos;ll generate a password reset link.
          </p>

          {error && <div className="mt-5"><Alert tone="error">{error}</Alert></div>}

          {result ? (
            <div className="mt-6 space-y-4">
              <Alert tone="success" title="Reset link generated">
                {result.message}
              </Alert>
              {result.resetUrl && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <p className="font-semibold">Demo mode (no email service configured)</p>
                  <p className="mt-1 text-xs text-amber-800">Use this link to reset your password:</p>
                  <a href={result.resetUrl} className="mt-2 block break-all font-mono text-xs text-[#3B5BDB] underline">
                    {result.resetUrl}
                  </a>
                </div>
              )}
              <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-[#3B5BDB] hover:underline">
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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
              <Button type="submit" className="w-full" loading={loading}>
                Generate reset link
              </Button>
              <Link href="/login" className="block text-center text-sm font-medium text-slate-600 hover:text-slate-900">
                Back to sign in
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
