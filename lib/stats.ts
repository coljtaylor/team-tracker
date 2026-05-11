import { Competition } from "@prisma/client";

export type TeamSummary = {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
};

export function emptySummary(): TeamSummary {
  return {
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
  };
}

export function tallyMatch(
  s: TeamSummary,
  m: { ourScore: number; theirScore: number },
) {
  s.played += 1;
  s.goalsFor += m.ourScore;
  s.goalsAgainst += m.theirScore;
  if (m.ourScore > m.theirScore) s.won += 1;
  else if (m.ourScore < m.theirScore) s.lost += 1;
  else s.drawn += 1;
}

export function points(s: TeamSummary): number {
  return s.won * 3 + s.drawn;
}

export function goalDifference(s: TeamSummary): number {
  return s.goalsFor - s.goalsAgainst;
}

export type PlayerStats = {
  playerId: number;
  appearances: number;
  starts: number;
  minutes: number;
  goals: number;
  assists: number;
  motms: number;
};

export function emptyPlayerStats(playerId: number): PlayerStats {
  return {
    playerId,
    appearances: 0,
    starts: 0,
    minutes: 0,
    goals: 0,
    assists: 0,
    motms: 0,
  };
}

export type MatchLike = {
  ourScore: number;
  theirScore: number;
  competition: Competition;
  appearances: Array<{
    playerId: number;
    started: boolean;
    minutes: number | null;
    motm: boolean;
  }>;
  goals: Array<{
    scorerId: number | null;
    assistId: number | null;
    ownGoal: boolean;
  }>;
};

export type AggregatedStats = {
  team: TeamSummary;
  byCompetition: Record<Competition, TeamSummary>;
  byPlayer: Map<number, PlayerStats>;
};

export function aggregate(matches: MatchLike[]): AggregatedStats {
  const team = emptySummary();
  const byCompetition: Record<Competition, TeamSummary> = {
    LEAGUE: emptySummary(),
    CUP: emptySummary(),
    FRIENDLY: emptySummary(),
    TOURNAMENT: emptySummary(),
  };
  const byPlayer = new Map<number, PlayerStats>();

  function bump(playerId: number): PlayerStats {
    let s = byPlayer.get(playerId);
    if (!s) {
      s = emptyPlayerStats(playerId);
      byPlayer.set(playerId, s);
    }
    return s;
  }

  for (const m of matches) {
    tallyMatch(team, m);
    tallyMatch(byCompetition[m.competition], m);
    for (const a of m.appearances) {
      const s = bump(a.playerId);
      s.appearances += 1;
      if (a.started) s.starts += 1;
      s.minutes += a.minutes ?? 0;
      if (a.motm) s.motms += 1;
    }
    for (const g of m.goals) {
      if (!g.ownGoal && g.scorerId != null) bump(g.scorerId).goals += 1;
      if (g.assistId != null) bump(g.assistId).assists += 1;
    }
  }

  return { team, byCompetition, byPlayer };
}
