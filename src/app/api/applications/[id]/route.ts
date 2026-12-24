import { NextRequest } from "next/server";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  status: z.enum(["Interested", "Applied", "Shortlisted", "Interview", "Selected", "Rejected"]).optional(),
  appliedDate: z.string().optional().nullable(),
  interviewDate: z.string().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  resumeId: z.string().uuid().optional().nullable(),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [existing] = await db.select().from(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, user.id))).limit(1);
    if (!existing) return Response.json({ error: "Application not found" }, { status: 404 });

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });
    const data = parsed.data;

    const [updated] = await db.update(applications).set({
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.appliedDate !== undefined ? { appliedDate: data.appliedDate ? new Date(data.appliedDate) : null } : {}),
      ...(data.interviewDate !== undefined ? { interviewDate: data.interviewDate ? new Date(data.interviewDate) : null } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.resumeId !== undefined ? { resumeId: data.resumeId } : {}),
      updatedAt: new Date(),
    }).where(eq(applications.id, id)).returning();

    return Response.json({ application: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [existing] = await db.select({ id: applications.id }).from(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, user.id))).limit(1);
    if (!existing) return Response.json({ error: "Application not found" }, { status: 404 });
    await db.delete(applications).where(eq(applications.id, id));
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
