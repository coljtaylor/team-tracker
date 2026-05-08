"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Position } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const POSITIONS = Object.values(Position);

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

function parseOptionalDate(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value === "") return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error("Invalid date of birth");
  return d;
}

function parseOptionalPosition(
  value: FormDataEntryValue | null,
): Position | null {
  if (typeof value !== "string" || value === "") return null;
  if (!POSITIONS.includes(value as Position)) {
    throw new Error("Invalid position");
  }
  return value as Position;
}

export async function createPlayer(formData: FormData) {
  const firstName = parseString(formData.get("firstName"), "First name");
  const lastName = parseString(formData.get("lastName"), "Last name");
  const dob = parseOptionalDate(formData.get("dob"));
  const preferredPosition = parseOptionalPosition(
    formData.get("preferredPosition"),
  );
  const notes = parseOptionalString(formData.get("notes"));

  await prisma.player.create({
    data: { firstName, lastName, dob, preferredPosition, notes },
  });
  revalidatePath("/players");
}

export async function updatePlayer(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) throw new Error("Invalid id");

  const firstName = parseString(formData.get("firstName"), "First name");
  const lastName = parseString(formData.get("lastName"), "Last name");
  const dob = parseOptionalDate(formData.get("dob"));
  const preferredPosition = parseOptionalPosition(
    formData.get("preferredPosition"),
  );
  const notes = parseOptionalString(formData.get("notes"));

  await prisma.player.update({
    where: { id },
    data: { firstName, lastName, dob, preferredPosition, notes },
  });
  revalidatePath("/players");
  redirect("/players");
}

export async function deletePlayer(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) throw new Error("Invalid id");

  await prisma.player.delete({ where: { id } });
  revalidatePath("/players");
}
