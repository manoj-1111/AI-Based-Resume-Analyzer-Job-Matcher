import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Ensure seed data exists (admin + sample jobs)
  try {
    await ensureSeedData();
  } catch (e) {
    // Don't block the app if seeding fails (e.g. during build without DB)
    console.error("Seed error:", e);
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return <AppShell user={user}>{children}</AppShell>;
}
