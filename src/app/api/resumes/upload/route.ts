import { NextRequest } from "next/server";
import { db } from "@/db";
import { resumes, extractedSkills } from "@/db/schema";
import { requireUser, handleApiError } from "@/lib/auth";
import { extractTextFromBuffer, parseResumeText } from "@/lib/parser";
import { mkdir, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import crypto from "crypto";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return Response.json({ error: "No file uploaded." }, { status: 400 });
    }

    const originalName = file.name || "resume";
    const ext = path.extname(originalName).toLowerCase();
    if (ext !== ".pdf" && ext !== ".docx") {
      return Response.json({ error: "Only PDF and DOCX files are supported." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return Response.json({ error: "File is too large. Maximum size is 5MB." }, { status: 400 });
    }

    if (file.size === 0) {
      return Response.json({ error: "The uploaded file is empty." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const fileType = ext === ".pdf" ? "pdf" : "docx";

    let extractedText = "";
    try {
      extractedText = await extractTextFromBuffer(bytes, fileType);
    } catch (err) {
      console.error("Text extraction failed:", err);
      return Response.json({ error: "Could not extract text from this file. Please ensure it is a valid, text-based PDF or DOCX." }, { status: 422 });
    }

    if (!extractedText || extractedText.trim().length < 30) {
      return Response.json({ error: "Very little text could be extracted from this file. Please upload a text-based resume (not a scanned image)." }, { status: 422 });
    }

    const parsed = parseResumeText(extractedText);

    // Save file to a writable directory (process.cwd() is read-only on serverless hosts like Vercel)
    const uploadsDir = path.join(os.tmpdir(), "uploads");
    await mkdir(uploadsDir, { recursive: true });
    const safeName = `${crypto.randomUUID()}${ext}`;
    const filePath = path.join(uploadsDir, safeName);
    await writeFile(filePath, bytes);

    const [resume] = await db
      .insert(resumes)
      .values({
        userId: user.id,
        fileName: originalName.slice(0, 255),
        fileType,
        fileSize: file.size,
        filePath,
        extractedText,
        parsedJson: parsed,
      })
      .returning();

    // Store extracted skills
    const skillRows = [
      ...parsed.skills.map((skill) => ({ resumeId: resume.id, skill, category: "technical" as const, confidence: 0.9 })),
      ...parsed.softSkills.map((skill) => ({ resumeId: resume.id, skill, category: "soft" as const, confidence: 0.8 })),
    ];
    if (skillRows.length > 0) {
      // de-dupe by skill+category
      const seen = new Set<string>();
      const unique = skillRows.filter((r) => {
        const k = `${r.skill.toLowerCase()}|${r.category}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      await db.insert(extractedSkills).values(unique);
    }

    return Response.json({
      resume: {
        id: resume.id,
        fileName: resume.fileName,
        fileType: resume.fileType,
        fileSize: resume.fileSize,
        createdAt: resume.createdAt,
        parsed: resume.parsedJson,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
