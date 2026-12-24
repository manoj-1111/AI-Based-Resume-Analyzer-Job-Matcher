import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin, handleApiError } from "@/lib/auth";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    await requireAdmin();
    const rows = await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      location: users.location,
      headline: users.headline,
      createdAt: users.createdAt,
    }).from(users).orderBy(desc(users.createdAt));
    return Response.json({ users: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
