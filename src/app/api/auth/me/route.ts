import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser, handleApiError, requireUser } from "@/lib/auth";
import { z } from "zod";

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return Response.json({ user: null }, { status: 200 });
    }
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        location: users.location,
        headline: users.headline,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, session.id))
      .limit(1);

    return Response.json({ user: user ?? null });
  } catch (error) {
    return handleApiError(error);
  }
}

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  location: z.string().max(120).optional().nullable(),
  headline: z.string().max(200).optional().nullable(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Invalid input" }, { status: 400 });
    }
    const [updated] = await db
      .update(users)
      .set({
        ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.location !== undefined ? { location: parsed.data.location } : {}),
        ...(parsed.data.headline !== undefined ? { headline: parsed.data.headline } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        location: users.location,
        headline: users.headline,
      });

    return Response.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
