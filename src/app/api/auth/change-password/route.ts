import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser, handleApiError, hashPassword, verifyPassword } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireUser();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "New password must be at least 8 characters." }, { status: 400 });
    }

    const [user] = await db.select().from(users).where(eq(users.id, session.id)).limit(1);
    if (!user) return Response.json({ error: "User not found" }, { status: 404 });

    const ok = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
    if (!ok) return Response.json({ error: "Current password is incorrect." }, { status: 400 });

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, user.id));

    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
