import { NextRequest } from "next/server";
import { db } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { eq, and, gt, isNull } from "drizzle-orm";
import { handleApiError, hashPassword } from "@/lib/auth";
import { z } from "zod";
import crypto from "crypto";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Invalid input. Password must be at least 8 characters." }, { status: 400 });
    }

    const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
    const now = new Date();

    const [record] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          gt(passwordResetTokens.expiresAt, now),
          isNull(passwordResetTokens.usedAt)
        )
      )
      .limit(1);

    if (!record) {
      return Response.json({ error: "This reset link is invalid or has expired." }, { status: 400 });
    }

    const newHash = await hashPassword(parsed.data.password);
    await db.update(users).set({ passwordHash: newHash, updatedAt: now }).where(eq(users.id, record.userId));
    await db.update(passwordResetTokens).set({ usedAt: now }).where(eq(passwordResetTokens.id, record.id));

    return Response.json({ ok: true, message: "Password has been reset successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
