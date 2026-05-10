import { NextResponse } from "next/server";
import Papa from "papaparse";
import { z } from "zod";
import { getDb } from "@/src/db";
import {
  applicationFiles,
  applicationLinks,
  applications,
  stageConfig
} from "@/src/db/schema";
import { and, asc, eq, sql } from "drizzle-orm";

const jsonSchema = z.object({
  version: z.number(),
  exportedAt: z.string().optional(),
  stages: z
    .array(
      z.object({
        id: z.number().optional(),
        name: z.string(),
        order: z.number(),
        isActive: z.boolean().optional()
      })
    )
    .optional(),
  applications: z.array(z.any()),
  links: z.array(z.any()).optional(),
  files: z.array(z.any()).optional()
});

async function ensureStageId(db: Awaited<ReturnType<typeof getDb>>, stageName: string) {
  const existing = await db
    .select()
    .from(stageConfig)
    .where(eq(stageConfig.name, stageName))
    .limit(1);
  if (existing[0]) return existing[0].id;

  const maxOrderRows = await db
    .select({ maxOrder: sql<number>`max(${stageConfig.order})`.mapWith(Number) })
    .from(stageConfig);
  const nextOrder = (maxOrderRows[0]?.maxOrder ?? 0) + 10;

  const inserted = await db
    .insert(stageConfig)
    .values({ name: stageName, order: nextOrder, isActive: true })
    .returning();
  return inserted[0]!.id;
}

function parseMaybeDate(v: unknown) {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function POST(req: Request) {
  const form = await req.formData();
  const replace = String(form.get("replace") ?? "") === "1";
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  const name = (file.name ?? "").toLowerCase();
  const text = await file.text();

  const db = await getDb();

  if (replace) {
    // Order matters for FK constraints.
    await db.delete(applicationFiles);
    await db.delete(applicationLinks);
    await db.delete(applications);
    await db.delete(stageConfig);
  }

  // Ensure default stages exist after wipe.
  const stagesExisting = await db
    .select()
    .from(stageConfig)
    .orderBy(asc(stageConfig.order));
  if (stagesExisting.length === 0) {
    await db.insert(stageConfig).values([
      { name: "Wishlist", order: 10, isActive: true },
      { name: "Applied", order: 20, isActive: true },
      { name: "Screening", order: 30, isActive: true },
      { name: "Interview", order: 40, isActive: true },
      { name: "Offer", order: 50, isActive: true },
      { name: "Rejected", order: 60, isActive: true }
    ]);
  }

  if (name.endsWith(".json")) {
    const parsed = jsonSchema.parse(JSON.parse(text));

    if (parsed.stages?.length) {
      for (const s of parsed.stages) {
        const existing = await db
          .select()
          .from(stageConfig)
          .where(eq(stageConfig.name, s.name))
          .limit(1);
        if (existing[0]) continue;
        await db.insert(stageConfig).values({
          name: s.name,
          order: s.order,
          isActive: s.isActive ?? true
        });
      }
    }

    const stageById = new Map(
      (
        await db.select().from(stageConfig).orderBy(asc(stageConfig.order))
      ).map((s) => [s.id, s.name] as const)
    );

    // Insert applications, keeping a map from old id (if present) to new id.
    const idMap = new Map<number, number>();
    for (const a of parsed.applications) {
      const company = String(a.company ?? "").trim();
      const role = String(a.role ?? "").trim();
      if (!company || !role) continue;

      const stageIdRaw = a.stageId ?? a.stage_id ?? a.stage;
      let stageId: number | null = null;
      if (typeof stageIdRaw === "number") stageId = stageIdRaw;
      if (typeof stageIdRaw === "string" && stageIdRaw.trim()) {
        // stage might be a name in some exports
        stageId = await ensureStageId(db, stageIdRaw.trim());
      }

      if (!stageId) {
        // fallback to "Applied"
        const appliedStage = await db
          .select()
          .from(stageConfig)
          .where(eq(stageConfig.name, "Applied"))
          .limit(1);
        stageId = appliedStage[0]?.id ?? (await ensureStageId(db, "Applied"));
      }

      const inserted = await db
        .insert(applications)
        .values({
          company,
          role,
          stageId,
          location: a.location ? String(a.location) : null,
          isRemote: Boolean(a.isRemote),
          source: a.source ? String(a.source) : null,
          jobUrl: a.jobUrl ? String(a.jobUrl) : null,
          appliedDate: parseMaybeDate(a.appliedDate),
          followUpDate: parseMaybeDate(a.followUpDate),
          salaryMin: typeof a.salaryMin === "number" ? a.salaryMin : null,
          salaryMax: typeof a.salaryMax === "number" ? a.salaryMax : null,
          notes: a.notes ? String(a.notes) : null,
          isArchived: Boolean(a.isArchived),
          createdAt: parseMaybeDate(a.createdAt) ?? new Date(),
          updatedAt: parseMaybeDate(a.updatedAt) ?? new Date()
        })
        .returning({ id: applications.id });

      const oldId = typeof a.id === "number" ? a.id : null;
      if (oldId) idMap.set(oldId, inserted[0]!.id);
    }

    if (parsed.links?.length) {
      for (const l of parsed.links) {
        const oldAppId = typeof l.applicationId === "number" ? l.applicationId : null;
        const newAppId = oldAppId ? idMap.get(oldAppId) : null;
        if (!newAppId) continue;
        const url = String(l.url ?? "").trim();
        if (!url) continue;
        await db.insert(applicationLinks).values({
          applicationId: newAppId,
          label: l.label ? String(l.label) : null,
          url,
          createdAt: parseMaybeDate(l.createdAt) ?? new Date()
        });
      }
    }

    return NextResponse.redirect(new URL("/settings", req.url));
  }

  // CSV import
  const parsedCsv = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true
  });

  if (parsedCsv.errors.length) {
    return NextResponse.json(
      { error: "CSV parse error", details: parsedCsv.errors },
      { status: 400 }
    );
  }

  for (const row of parsedCsv.data) {
    const company = (row.company ?? "").trim();
    const role = (row.role ?? "").trim();
    if (!company || !role) continue;

    const stageName = (row.stage ?? row.status ?? "").trim() || "Applied";
    const stageId = await ensureStageId(db, stageName);

    await db.insert(applications).values({
      company,
      role,
      stageId,
      location: (row.location ?? "").trim() || null,
      isRemote: row.isRemote === "1" || row.isRemote?.toLowerCase() === "true",
      source: (row.source ?? "").trim() || null,
      jobUrl: (row.jobUrl ?? "").trim() || null,
      appliedDate: parseMaybeDate(row.appliedDate),
      followUpDate: parseMaybeDate(row.followUpDate),
      salaryMin: row.salaryMin ? Number(row.salaryMin) : null,
      salaryMax: row.salaryMax ? Number(row.salaryMax) : null,
      notes: (row.notes ?? "").trim() || null,
      isArchived: row.isArchived === "1",
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

  return NextResponse.redirect(new URL("/settings", req.url));
}

