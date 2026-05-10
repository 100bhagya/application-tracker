import { NextResponse } from "next/server";
import Papa from "papaparse";
import { getDb } from "@/src/db";
import {
  applicationFiles,
  applicationLinks,
  applications,
  stageConfig
} from "@/src/db/schema";
import { asc, eq } from "drizzle-orm";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const format = (url.searchParams.get("format") ?? "json").toLowerCase();

  const db = await getDb();
  const stages = await db
    .select()
    .from(stageConfig)
    .orderBy(asc(stageConfig.order));

  const apps = await db
    .select()
    .from(applications)
    .orderBy(asc(applications.id));

  const links = await db
    .select()
    .from(applicationLinks)
    .orderBy(asc(applicationLinks.id));

  const files = await db
    .select()
    .from(applicationFiles)
    .orderBy(asc(applicationFiles.id));

  if (format === "csv") {
    const stageById = new Map(stages.map((s) => [s.id, s.name] as const));
    const csvRows = apps.map((a) => ({
      id: a.id,
      company: a.company,
      role: a.role,
      stage: stageById.get(a.stageId) ?? String(a.stageId),
      location: a.location ?? "",
      isRemote: a.isRemote ? "1" : "0",
      source: a.source ?? "",
      jobUrl: a.jobUrl ?? "",
      appliedDate: a.appliedDate ? a.appliedDate.toISOString() : "",
      followUpDate: a.followUpDate ? a.followUpDate.toISOString() : "",
      salaryMin: a.salaryMin ?? "",
      salaryMax: a.salaryMax ?? "",
      notes: a.notes ?? "",
      isArchived: a.isArchived ? "1" : "0",
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString()
    }));

    const csv = Papa.unparse(csvRows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"application-tracker-export.csv\""
      }
    });
  }

  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    stages,
    applications: apps,
    links,
    files: files.map((f) => ({
      ...f,
      // files are not embedded; this is metadata only
      embedded: false
    }))
  };

  return NextResponse.json(payload, {
    headers: {
      "Content-Disposition": "attachment; filename=\"application-tracker-export.json\""
    }
  });
}

