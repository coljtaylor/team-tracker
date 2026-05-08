import { Competition, Venue } from "@prisma/client";

export const VENUE_LABELS: Record<Venue, string> = {
  HOME: "Home",
  AWAY: "Away",
  NEUTRAL: "Neutral",
};

export const COMPETITION_LABELS: Record<Competition, string> = {
  LEAGUE: "League",
  CUP: "Cup",
  FRIENDLY: "Friendly",
  TOURNAMENT: "Tournament",
};

export type MatchResult = "W" | "L" | "D";

export function resultOf(ourScore: number, theirScore: number): MatchResult {
  if (ourScore > theirScore) return "W";
  if (ourScore < theirScore) return "L";
  return "D";
}

export function resultClass(result: MatchResult): string {
  switch (result) {
    case "W":
      return "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30";
    case "L":
      return "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30";
    case "D":
      return "bg-zinc-500/15 text-zinc-700 dark:text-zinc-400 border-zinc-500/30";
  }
}
