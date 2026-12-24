import { NextRequest } from "next/server";
import { db } from "@/db";
import { reportedIssues } from "@/db/schema";
import { requireUser, requireAdmin, handleApiError, getCurrentUser } from "@/lib/auth";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  subject: z.string().min(3).max(200),
  message: z.string().min(5).max(5000),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });
    const [issue] = await db.insert(reportedIssues).values({
      userId: user.id,
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
    }).returning();
    return Response.json({ issue });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    await requireAdmin();
    const rows = await db.select().from(reportedIssues).orderBy(desc(reportedIssues.createdAt)).limit(100);
    return Response.json({ issues: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
