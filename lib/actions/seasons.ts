"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

function parseDate(value: FormDataEntryValue | null, field: string) {
  if (typeof value !== "string" || value === "") {
    throw new Error(`${field} is required`);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`${field} is invalid`);
  return d;
}

function parseName(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error("Name is required");
  }
  return value.trim();
}

export async function createSeason(formData: FormData) {
  const name = parseName(formData.get("name"));
  const startDate = parseDate(formData.get("startDate"), "Start date");
  const endDate = parseDate(formData.get("endDate"), "End date");

  await prisma.season.create({ data: { name, startDate, endDate } });
  revalidatePath("/seasons");
}

export async function updateSeason(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) throw new Error("Invalid id");

  const name = parseName(formData.get("name"));
  const startDate = parseDate(formData.get("startDate"), "Start date");
  const endDate = parseDate(formData.get("endDate"), "End date");

  await prisma.season.update({
    where: { id },
    data: { name, startDate, endDate },
  });
  revalidatePath("/seasons");
  revalidatePath(`/seasons/${id}`);
  redirect("/seasons");
}

export async function deleteSeason(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) throw new Error("Invalid id");

  await prisma.season.delete({ where: { id } });
  revalidatePath("/seasons");
}
