import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/src/db";
import { getDataDir } from "@/src/data-dir";
import { applicationFiles, applications } from "@/src/db/schema";
import { eq } from "drizzle-orm";

function safeBasename(name: string) {
  const base = path.basename(name);
  return base.replace(/[^\w.\- ]+/g, "_");
}

export async function POST(req: Request) {
  const form = await req.formData();
  const applicationIdRaw = String(form.get("applicationId") ?? "");
  const applicationId = Number(applicationIdRaw);
  if (!Number.isFinite(applicationId)) {
    return NextResponse.json({ error: "Invalid applicationId" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  const db = await getDb();
  const app = await db
    .select({ id: applications.id })
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1);
  if (!app[0]) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const dataDir = getDataDir();
  const uploadsDir = path.join(dataDir, "uploads", String(applicationId));
  await fs.mkdir(uploadsDir, { recursive: true });

  const original = safeBasename(file.name || "upload");
  const storedName = `${crypto.randomUUID()}-${original}`;
  const storedPath = path.join(uploadsDir, storedName);
  const relStoredPath = path.relative(dataDir, storedPath);

  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(storedPath, bytes);

  await db.insert(applicationFiles).values({
    applicationId,
    originalName: original,
    storedPath: relStoredPath,
    mimeType: file.type || null,
    sizeBytes: bytes.length,
    createdAt: new Date()
  });

  return NextResponse.redirect(new URL(`/applications/${applicationId}`, req.url));
}

