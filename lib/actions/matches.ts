"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Competition, Venue } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const VENUES = Object.values(Venue);
const COMPETITIONS = Object.values(Competition);

function parseId(value: FormDataEntryValue | null, field: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`Invalid ${field}`);
  return n;
}

function parseString(value: FormDataEntryValue | null, field: string) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function parseOptionalString(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const t = value.trim();
  return t === "" ? null : t;
}

function parseDate(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value === "") {
    throw new Error("Date is required");
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error("Invalid date");
  return d;
}

function parseScore(value: FormDataEntryValue | null, field: string) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 99) {
    throw new Error(`${field} must be 0–99`);
  }
  return n;
}

function parseVenue(value: FormDataEntryValue | null): Venue {
  if (typeof value !== "string" || !VENUES.includes(value as Venue)) {
    throw new Error("Invalid venue");
  }
  return value as Venue;
}

function parseCompetition(value: FormDataEntryValue | null): Competition {
  if (
    typeof value !== "string" ||
    !COMPETITIONS.includes(value as Competition)
  ) {
    throw new Error("Invalid competition");
  }
  return value as Competition;
}

function readMatchFields(formData: FormData) {
  return {
    seasonId: parseId(formData.get("seasonId"), "season id"),
    date: parseDate(formData.get("date")),
    opponent: parseString(formData.get("opponent"), "Opponent"),
    venue: parseVenue(formData.get("venue")),
    competition: parseCompetition(formData.get("competition")),
    ourScore: parseScore(formData.get("ourScore"), "Our score"),
    theirScore: parseScore(formData.get("theirScore"), "Their score"),
    notes: parseOptionalString(formData.get("notes")),
  };
}

export async function createMatch(formData: FormData) {
  const data = readMatchFields(formData);
  await prisma.match.create({ data });
  revalidatePath("/matches");
  revalidatePath(`/seasons/${data.seasonId}`);
}

export async function updateMatch(formData: FormData) {
  const id = parseId(formData.get("id"), "id");
  const data = readMatchFields(formData);
  await prisma.match.update({ where: { id }, data });
  revalidatePath("/matches");
  revalidatePath(`/seasons/${data.seasonId}`);
  redirect("/matches");
}

export async function deleteMatch(formData: FormData) {
  const id = parseId(formData.get("id"), "id");
  const m = await prisma.match.delete({ where: { id } });
  revalidatePath("/matches");
  revalidatePath(`/seasons/${m.seasonId}`);
}
