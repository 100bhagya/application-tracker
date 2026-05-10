"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/src/db";
import { applications } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import {
  applicationFiles,
  applicationLinks,
  reminders,
  stageConfig
} from "@/src/db/schema";
import { and, asc } from "drizzle-orm";

const createSchema = z.object({
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  stageId: z.coerce.number().int().positive(),
  location: z.string().trim().optional().or(z.literal("")),
  jobUrl: z.string().trim().optional().or(z.literal("")),
  appliedDate: z.string().trim().optional().or(z.literal("")),
  followUpDate: z.string().trim().optional().or(z.literal("")),
  isRemote: z.coerce.boolean().optional()
});

function parseDateInput(s?: string) {
  if (!s) return undefined;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return undefined;
  return d;
}

function getFormString(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

export async function createApplication(formData: FormData) {
  const parsed = createSchema.parse({
    company: getFormString(formData, "company"),
    role: getFormString(formData, "role"),
    stageId: getFormString(formData, "stageId"),
    location: getFormString(formData, "location"),
    jobUrl: getFormString(formData, "jobUrl"),
    appliedDate: getFormString(formData, "appliedDate"),
    followUpDate: getFormString(formData, "followUpDate"),
    isRemote: formData.get("isRemote") === "1"
  });

  const db = await getDb();
  const now = new Date();

  await db.insert(applications).values({
    company: parsed.company,
    role: parsed.role,
    stageId: parsed.stageId,
    location: parsed.location || null,
    jobUrl: parsed.jobUrl || null,
    appliedDate: parseDateInput(parsed.appliedDate),
    followUpDate: parseDateInput(parsed.followUpDate),
    isRemote: Boolean(parsed.isRemote),
    createdAt: now,
    updatedAt: now
  });

  revalidatePath("/applications");
  redirect("/applications");
}

export async function setApplicationStage(input: {
  applicationId: number;
  stageId: number;
}) {
  const db = await getDb();
  await db
    .update(applications)
    .set({ stageId: input.stageId, updatedAt: new Date() })
    .where(eq(applications.id, input.applicationId));

  revalidatePath("/applications");
  revalidatePath(`/applications/${input.applicationId}`);
}

export async function setApplicationArchived(input: {
  applicationId: number;
  archived: boolean;
}) {
  const db = await getDb();
  await db
    .update(applications)
    .set({ isArchived: input.archived, updatedAt: new Date() })
    .where(eq(applications.id, input.applicationId));

  revalidatePath("/applications");
  revalidatePath(`/applications/${input.applicationId}`);
}

export async function deleteApplication(input: { applicationId: number }) {
  const db = await getDb();
  const id = input.applicationId;
  // Delete dependents first (SQLite may not enforce FK cascade).
  await db.delete(reminders).where(eq(reminders.applicationId, id));
  await db.delete(applicationFiles).where(eq(applicationFiles.applicationId, id));
  await db.delete(applicationLinks).where(eq(applicationLinks.applicationId, id));
  await db.delete(applications).where(eq(applications.id, id));
  revalidatePath("/applications");
}

const updateSchema = z.object({
  applicationId: z.coerce.number().int().positive(),
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  stageId: z.coerce.number().int().positive(),
  location: z.string().trim().optional().or(z.literal("")),
  jobUrl: z.string().trim().optional().or(z.literal("")),
  appliedDate: z.string().trim().optional().or(z.literal("")),
  followUpDate: z.string().trim().optional().or(z.literal("")),
  salaryMin: z.string().trim().optional().or(z.literal("")),
  salaryMax: z.string().trim().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  isRemote: z.coerce.boolean().optional()
});

function parseOptionalNumber(s?: string) {
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

export async function updateApplication(formData: FormData) {
  const parsed = updateSchema.parse({
    applicationId: getFormString(formData, "applicationId"),
    company: getFormString(formData, "company"),
    role: getFormString(formData, "role"),
    stageId: getFormString(formData, "stageId"),
    location: getFormString(formData, "location"),
    jobUrl: getFormString(formData, "jobUrl"),
    appliedDate: getFormString(formData, "appliedDate"),
    followUpDate: getFormString(formData, "followUpDate"),
    salaryMin: getFormString(formData, "salaryMin"),
    salaryMax: getFormString(formData, "salaryMax"),
    notes: getFormString(formData, "notes"),
    isRemote: formData.get("isRemote") === "1"
  });

  const db = await getDb();
  await db
    .update(applications)
    .set({
      company: parsed.company,
      role: parsed.role,
      stageId: parsed.stageId,
      location: parsed.location || null,
      jobUrl: parsed.jobUrl || null,
      appliedDate: parseDateInput(parsed.appliedDate),
      followUpDate: parseDateInput(parsed.followUpDate),
      salaryMin: parseOptionalNumber(parsed.salaryMin),
      salaryMax: parseOptionalNumber(parsed.salaryMax),
      notes: parsed.notes || null,
      isRemote: Boolean(parsed.isRemote),
      updatedAt: new Date()
    })
    .where(eq(applications.id, parsed.applicationId));

  revalidatePath("/applications");
  revalidatePath(`/applications/${parsed.applicationId}`);
  redirect(`/applications/${parsed.applicationId}`);
}

const linkSchema = z.object({
  applicationId: z.coerce.number().int().positive(),
  label: z.string().trim().optional().or(z.literal("")),
  url: z.string().trim().url()
});

export async function addApplicationLink(formData: FormData) {
  const parsed = linkSchema.parse({
    applicationId: getFormString(formData, "applicationId"),
    label: getFormString(formData, "label"),
    url: getFormString(formData, "url")
  });

  const db = await getDb();
  await db.insert(applicationLinks).values({
    applicationId: parsed.applicationId,
    label: parsed.label || null,
    url: parsed.url,
    createdAt: new Date()
  });

  revalidatePath(`/applications/${parsed.applicationId}`);
  redirect(`/applications/${parsed.applicationId}`);
}

export async function deleteApplicationLink(input: {
  applicationId: number;
  linkId: number;
}) {
  const db = await getDb();
  await db
    .delete(applicationLinks)
    .where(
      and(
        eq(applicationLinks.id, input.linkId),
        eq(applicationLinks.applicationId, input.applicationId)
      )
    );
  revalidatePath(`/applications/${input.applicationId}`);
}

export async function listStages() {
  const db = await getDb();
  return db
    .select()
    .from(stageConfig)
    .where(eq(stageConfig.isActive, true))
    .orderBy(asc(stageConfig.order));
}

export async function listApplicationLinks(applicationId: number) {
  const db = await getDb();
  return db
    .select()
    .from(applicationLinks)
    .where(eq(applicationLinks.applicationId, applicationId))
    .orderBy(asc(applicationLinks.id));
}

export async function listApplicationFiles(applicationId: number) {
  const db = await getDb();
  return db
    .select()
    .from(applicationFiles)
    .where(eq(applicationFiles.applicationId, applicationId))
    .orderBy(asc(applicationFiles.id));
}

