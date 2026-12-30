import { NextRequest } from "next/server";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, signToken, setSessionCookie, handleApiError } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(255),
  password: z.string().min(8).max(100),
  role: z.enum(["candidate", "admin"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const { name, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    await ensureSchema();

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (existing) {
      return Response.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    // Only allow admin creation via a secret code in env for safety; default to candidate
    let role: "candidate" | "admin" = "candidate";
    if (parsed.data.role === "admin") {
      const adminCode = (body as { adminCode?: string }).adminCode;
      const expected = process.env.ADMIN_SIGNUP_CODE || "RESUMEAI_ADMIN_2026";
      if (adminCode && adminCode === expected) {
        role = "admin";
      }
      // silently fall back to candidate if code is wrong/missing
    }

    const passwordHash = await hashPassword(password);
    const [created] = await db
      .insert(users)
      .values({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role,
      })
      .returning({ id: users.id, name: users.name, email: users.email, role: users.role });

    const token = await signToken({
      id: created.id,
      name: created.name,
      email: created.email,
      role: created.role === "admin" ? "admin" : "candidate",
    });
    await setSessionCookie(token);

    return Response.json({
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
