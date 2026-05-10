import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getDb } from "@/src/db";
import { getDataDir } from "@/src/data-dir";
import { applicationFiles } from "@/src/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;
  const id = Number(fileId);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid fileId" }, { status: 400 });
  }

  const db = await getDb();
  const rows = await db
    .select()
    .from(applicationFiles)
    .where(eq(applicationFiles.id, id))
    .limit(1);

  const file = rows[0];
  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const dataDir = getDataDir();
  const relativePath = file.storedPath.replace(/^data\//, "");
  const resolvedDataDir = path.resolve(dataDir);
  const abs = path.resolve(resolvedDataDir, relativePath);
  if (abs !== resolvedDataDir && !abs.startsWith(resolvedDataDir + path.sep)) {
    return NextResponse.json({ error: "Invalid stored path" }, { status: 400 });
  }
  const data = await fs.readFile(abs);

  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": file.mimeType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file.originalName.replaceAll('"', "")}"`
    }
  });
}

