"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cn, initials } from "@/lib/utils";
import {
  LayoutDashboard,
  Upload,
  FileText,
  Briefcase,
  Target,
  TrendingUp,
  Sparkles,
  ClipboardList,
  User,
  Shield,
  LogOut,
  Menu,
  X,
  ChevronRight,
  BrainCircuit,
} from "lucide-react";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: "candidate" | "admin";
};

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/resumes/upload", label: "Upload Resume", icon: Upload },
  { href: "/jobs", label: "Job Descriptions", icon: Briefcase },
  { href: "/recommendations", label: "Job Matches", icon: Target },
  { href: "/skill-gap", label: "Skill Gap", icon: TrendingUp },
  { href: "/applications", label: "Applications", icon: ClipboardList },
  { href: "/profile", label: "Profile", icon: User },
];

const adminItems = [{ href: "/admin", label: "Admin Panel", icon: Shield }];

export function AppShell({
  user,
  children,
}: {
  user: AppUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const allItems = user.role === "admin" ? [...navItems, ...adminItems] : navItems;

  const NavContent = () => (
    <div className="flex h-full flex-col">
      <div className="px-5 py-6">
        <Link href="/dashboard" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B5BDB] to-[#7C3AED] text-white shadow-lg shadow-indigo-900/20">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white">ResumeAI</p>
            <p className="text-[11px] text-slate-400">Career Intelligence</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          Workspace
        </p>
        {allItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className={cn("h-4.5 w-4.5", active ? "text-[#A5B4FC]" : "text-slate-400 group-hover:text-slate-200")} />
              <span className="flex-1">{item.label}</span>
              {active && <ChevronRight className="h-4 w-4 text-slate-400" />}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 px-3 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 text-sm font-semibold text-white">
            {initials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.role === "admin" ? "Administrator" : "Candidate"}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] bg-[#111827] lg:block">
        <NavContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-[#111827] shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="lg:pl-[270px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm text-slate-500">
                Welcome back, <span className="font-medium text-slate-800">{user.name.split(" ")[0]}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/resumes/upload"
              className="inline-flex items-center gap-2 rounded-xl bg-[#3B5BDB] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2f4fc2]"
            >
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">Upload Resume</span>
              <span className="sm:hidden">Upload</span>
            </Link>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
