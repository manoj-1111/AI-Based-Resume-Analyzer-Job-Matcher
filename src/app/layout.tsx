import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ResumeAI — AI Resume Analyzer & Job Matcher",
  description:
    "Upload your resume, get ATS insights, match with jobs, and receive personalized improvement recommendations.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-screen bg-[#F6F8FC] font-[family-name:var(--font-jakarta)] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
