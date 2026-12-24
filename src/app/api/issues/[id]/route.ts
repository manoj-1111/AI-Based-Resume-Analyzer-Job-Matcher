import { NextRequest } from "next/server";
import { db } from "@/db";
import { reportedIssues } from "@/db/schema";
import { requireAdmin, handleApiError } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  status: z.enum(["open", "in_review", "resolved"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid status" }, { status: 400 });
    const [updated] = await db.update(reportedIssues).set({ status: parsed.data.status }).where(eq(reportedIssues.id, id)).returning();
    if (!updated) return Response.json({ error: "Issue not found" }, { status: 404 });
    return Response.json({ issue: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
