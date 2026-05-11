import Link from "next/link";
import { notFound } from "next/navigation";
import { Competition } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PageHeading } from "@/app/ui";
import { formatDate } from "@/lib/format";
import { COMPETITION_LABELS } from "@/lib/match";
import {
  aggregate,
  goalDifference,
  points,
  type PlayerStats,
} from "@/lib/stats";
import { TeamSummaryCards } from "@/app/stats-ui";

export const dynamic = "force-dynamic";

type RankedRow = PlayerStats & {
  name: string;
};

function rank(
  byPlayer: Map<number, PlayerStats>,
  names: Map<number, string>,
  metric: keyof Pick<PlayerStats, "goals" | "assists" | "appearances" | "motms">,
  limit = 10,
): RankedRow[] {
  return [...byPlayer.values()]
    .filter((s) => s[metric] > 0)
    .map((s) => ({ ...s, name: names.get(s.playerId) ?? `#${s.playerId}` }))
    .sort(
      (a, b) =>
        b[metric] - a[metric] ||
        b.goals + b.assists - (a.goals + a.assists) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}

export default async function SeasonStatsPage(
  props: PageProps<"/seasons/[id]/stats">,
) {
  const { id: idParam } = await props.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) notFound();

  const season = await prisma.season.findUnique({ where: { id } });
  if (!season) notFound();

  const matches = await prisma.match.findMany({
    where: { seasonId: id },
    include: {
      appearances: { include: { player: true } },
      goals: true,
    },
    orderBy: { date: "asc" },
  });

  const { team, byCompetition, byPlayer } = aggregate(matches);

  const names = new Map<number, string>();
  for (const m of matches) {
    for (const a of m.appearances) {
      names.set(a.playerId, `${a.player.firstName} ${a.player.lastName}`);
    }
  }

  const topScorers = rank(byPlayer, names, "goals");
  const topAssists = rank(byPlayer, names, "assists");
  const topApps = rank(byPlayer, names, "appearances");
  const topMotms = rank(byPlayer, names, "motms");

  const competitionsWithMatches = (
    Object.keys(byCompetition) as Competition[]
  ).filter((c) => byCompetition[c].played > 0);

  return (
    <div>
      <PageHeading
        title={`${season.name} stats`}
        subtitle={`${formatDate(season.startDate)} – ${formatDate(season.endDate)}`}
        action={
          <div className="flex gap-3 text-sm text-zinc-600 dark:text-zinc-400">
            <Link
              href={`/seasons/${season.id}`}
              className="hover:text-foreground"
            >
              Squad
            </Link>
            <Link href="/seasons" className="hover:text-foreground">
              All seasons
            </Link>
          </div>
        }
      />

      <section className="mb-8">
        <h2 className="text-sm font-semibold mb-3">Overall</h2>
        <TeamSummaryCards summary={team} />
      </section>

      {competitionsWithMatches.length > 1 && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold mb-3">By competition</h2>
          <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                <tr>
                  <th className="text-left font-medium px-3 py-2">Comp</th>
                  <th className="font-medium px-2 py-2 w-12">P</th>
                  <th className="font-medium px-2 py-2 w-12">W</th>
                  <th className="font-medium px-2 py-2 w-12">D</th>
                  <th className="font-medium px-2 py-2 w-12">L</th>
                  <th className="font-medium px-2 py-2 w-12">GF</th>
                  <th className="font-medium px-2 py-2 w-12">GA</th>
                  <th className="font-medium px-2 py-2 w-14">GD</th>
                  <th className="font-medium px-2 py-2 w-12">Pts</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {competitionsWithMatches.map((c) => {
                  const s = byCompetition[c];
                  const gd = goalDifference(s);
                  return (
                    <tr
                      key={c}
                      className="border-t border-black/10 dark:border-white/10"
                    >
                      <td className="font-sans px-3 py-2">
                        {COMPETITION_LABELS[c]}
                      </td>
                      <td className="text-center px-2 py-2">{s.played}</td>
                      <td className="text-center px-2 py-2">{s.won}</td>
                      <td className="text-center px-2 py-2">{s.drawn}</td>
                      <td className="text-center px-2 py-2">{s.lost}</td>
                      <td className="text-center px-2 py-2">{s.goalsFor}</td>
                      <td className="text-center px-2 py-2">
                        {s.goalsAgainst}
                      </td>
                      <td className="text-center px-2 py-2">
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="text-center px-2 py-2">{points(s)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {team.played === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No matches played yet this season.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Leaderboard title="Top scorers" rows={topScorers} metric="goals" />
          <Leaderboard
            title="Top assists"
            rows={topAssists}
            metric="assists"
          />
          <Leaderboard
            title="Most appearances"
            rows={topApps}
            metric="appearances"
          />
          <Leaderboard title="MOTM count" rows={topMotms} metric="motms" />
        </div>
      )}
    </div>
  );
}

function Leaderboard({
  title,
  rows,
  metric,
}: {
  title: string;
  rows: RankedRow[];
  metric: keyof Pick<PlayerStats, "goals" | "assists" | "appearances" | "motms">;
}) {
  return (
    <section>
      <h2 className="text-sm font-semibold mb-3">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">No data yet.</p>
      ) : (
        <ol className="rounded-lg border border-black/10 dark:border-white/10 divide-y divide-black/10 dark:divide-white/10">
          {rows.map((r, i) => (
            <li
              key={r.playerId}
              className="flex items-center justify-between px-4 py-2 gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs tabular-nums w-6 text-right text-zinc-600 dark:text-zinc-400">
                  {i + 1}.
                </span>
                <Link
                  href={`/players/${r.playerId}`}
                  className="font-medium hover:underline truncate"
                >
                  {r.name}
                </Link>
              </div>
              <span className="font-mono text-base tabular-nums">
                {r[metric]}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
