"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

function parseId(value: FormDataEntryValue | null, field: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`Invalid ${field}`);
  return n;
}

function parseOptionalSquadNumber(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 999) {
    throw new Error("Squad number must be 1–999");
  }
  return n;
}

export async function addToSquad(formData: FormData) {
  const seasonId = parseId(formData.get("seasonId"), "season id");
  const playerId = parseId(formData.get("playerId"), "player id");
  const squadNumber = parseOptionalSquadNumber(formData.get("squadNumber"));

  await prisma.playerSeason.create({
    data: { seasonId, playerId, squadNumber, active: true },
  });
  revalidatePath(`/seasons/${seasonId}`);
}

export async function updateSquadEntry(formData: FormData) {
  const id = parseId(formData.get("id"), "id");
  const seasonId = parseId(formData.get("seasonId"), "season id");
  const squadNumber = parseOptionalSquadNumber(formData.get("squadNumber"));
  const active = formData.get("active") === "on";

  await prisma.playerSeason.update({
    where: { id },
    data: { squadNumber, active },
  });
  revalidatePath(`/seasons/${seasonId}`);
}

export async function removeFromSquad(formData: FormData) {
  const id = parseId(formData.get("id"), "id");
  const seasonId = parseId(formData.get("seasonId"), "season id");

  await prisma.playerSeason.delete({ where: { id } });
  revalidatePath(`/seasons/${seasonId}`);
}
