"use server";

import { revalidatePath } from "next/cache";
import { Position } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const POSITIONS = Object.values(Position);

function parseId(value: FormDataEntryValue | null, field: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`Invalid ${field}`);
  return n;
}

function parseOptionalMinutes(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 200) {
    throw new Error("Minutes must be 0–200");
  }
  return n;
}

function parseOptionalPosition(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value === "") return null;
  if (!POSITIONS.includes(value as Position)) throw new Error("Invalid position");
  return value as Position;
}

export async function addAppearance(formData: FormData) {
  const matchId = parseId(formData.get("matchId"), "match id");
  const playerId = parseId(formData.get("playerId"), "player id");

  const player = await prisma.player.findUnique({
    where: { id: playerId },
    select: { preferredPosition: true },
  });

  await prisma.appearance.create({
    data: {
      matchId,
      playerId,
      started: true,
      position: player?.preferredPosition ?? null,
    },
  });
  revalidatePath(`/matches/${matchId}`);
}

export async function updateAppearance(formData: FormData) {
  const id = parseId(formData.get("id"), "id");
  const matchId = parseId(formData.get("matchId"), "match id");
  const started = formData.get("started") === "on";
  const motm = formData.get("motm") === "on";
  const minutes = parseOptionalMinutes(formData.get("minutes"));
  const position = parseOptionalPosition(formData.get("position"));

  await prisma.$transaction(async (tx) => {
    if (motm) {
      await tx.appearance.updateMany({
        where: { matchId, NOT: { id } },
        data: { motm: false },
      });
    }
    await tx.appearance.update({
      where: { id },
      data: { started, minutes, position, motm },
    });
  });
  revalidatePath(`/matches/${matchId}`);
}

export async function removeAppearance(formData: FormData) {
  const id = parseId(formData.get("id"), "id");
  const matchId = parseId(formData.get("matchId"), "match id");

  await prisma.appearance.delete({ where: { id } });
  revalidatePath(`/matches/${matchId}`);
}

export async function addGoal(formData: FormData) {
  const matchId = parseId(formData.get("matchId"), "match id");
  const scorerKey = formData.get("scorerKey");
  if (typeof scorerKey !== "string" || scorerKey === "") {
    throw new Error("Scorer is required");
  }

  const ownGoal = scorerKey === "OG";
  const scorerId = ownGoal ? null : Number(scorerKey);
  if (!ownGoal && !Number.isFinite(scorerId)) throw new Error("Invalid scorer");

  const assistRaw = formData.get("assistId");
  const assistId =
    typeof assistRaw === "string" && assistRaw !== "" ? Number(assistRaw) : null;
  if (assistId !== null && !Number.isFinite(assistId)) {
    throw new Error("Invalid assist");
  }
  if (assistId !== null && assistId === scorerId) {
    throw new Error("Scorer and assist cannot be the same player");
  }

  const minuteRaw = formData.get("minute");
  let minute: number | null = null;
  if (typeof minuteRaw === "string" && minuteRaw !== "") {
    const n = Number(minuteRaw);
    if (!Number.isInteger(n) || n < 0 || n > 200) {
      throw new Error("Minute must be 0–200");
    }
    minute = n;
  }

  await prisma.goal.create({
    data: { matchId, scorerId, assistId, minute, ownGoal },
  });
  revalidatePath(`/matches/${matchId}`);
}

export async function deleteGoal(formData: FormData) {
  const id = parseId(formData.get("id"), "id");
  const matchId = parseId(formData.get("matchId"), "match id");

  await prisma.goal.delete({ where: { id } });
  revalidatePath(`/matches/${matchId}`);
}
