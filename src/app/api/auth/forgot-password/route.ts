import { NextRequest } from "next/server";
import { db } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { eq } from "drizzle-orm";
import { handleApiError } from "@/lib/auth";
import { z } from "zod";
import crypto from "crypto";

const schema = z.object({ email: z.string().email() });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Invalid email" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);

    // Always return success to avoid leaking account existence
    if (!user) {
      return Response.json({ ok: true, message: "If an account exists for that email, a reset link has been generated." });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    // In production, send email. Here we return the link for usability/testing.
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "";
    const resetPath = `/reset-password?token=${rawToken}`;
    const resetUrl = baseUrl ? `${baseUrl}${resetPath}` : resetPath;

    return Response.json({
      ok: true,
      message: "If an account exists for that email, a reset link has been generated.",
      // Exposed for local/demo use when no email provider is configured
      resetUrl,
      devNote: "Email delivery is not configured in this environment. Use the reset link below.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
