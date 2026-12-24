import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin, handleApiError } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  role: z.enum(["candidate", "admin"]).optional(),
  name: z.string().min(2).max(120).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

    // Prevent admin from demoting themselves accidentally
    if (admin.id === id && parsed.data.role === "candidate") {
      return Response.json({ error: "You cannot demote your own admin account." }, { status: 400 });
    }

    const [updated] = await db.update(users).set({
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
      ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
      updatedAt: new Date(),
    }).where(eq(users.id, id)).returning({
      id: users.id, name: users.name, email: users.email, role: users.role,
    });

    if (!updated) return Response.json({ error: "User not found" }, { status: 404 });
    return Response.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    if (admin.id === id) {
      return Response.json({ error: "You cannot delete your own account from here." }, { status: 400 });
    }
    await db.delete(users).where(eq(users.id, id));
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
