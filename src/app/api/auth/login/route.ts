import { NextRequest } from "next/server";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, signToken, setSessionCookie, handleApiError } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";
import { z } from "zod";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Invalid email or password." }, { status: 400 });
    }

    const normalizedEmail = parsed.data.email.toLowerCase().trim();
    await ensureSchema();
    if (normalizedEmail === "admin@resumeai.com") {
      await ensureSeedData();
    }
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (!user) {
      return Response.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      return Response.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = await signToken({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role === "admin" ? "admin" : "candidate",
    });
    await setSessionCookie(token);

    return Response.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        location: user.location,
        headline: user.headline,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
