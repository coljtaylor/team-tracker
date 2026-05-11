import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageHeading } from "@/app/ui";
import { formatDate } from "@/lib/format";
import { COMPETITION_LABELS, VENUE_LABELS } from "@/lib/match";
import {
  aggregate,
  emptyPlayerStats,
  type PlayerStats,
} from "@/lib/stats";

export const dynamic = "force-dynamic";

function add(a: PlayerStats, b: PlayerStats): PlayerStats {
  return {
    playerId: a.playerId,
    appearances: a.appearances + b.appearances,
    starts: a.starts + b.starts,
    minutes: a.minutes + b.minutes,
    goals: a.goals + b.goals,
    assists: a.assists + b.assists,
    motms: a.motms + b.motms,
  };
}

export default async function PlayerProfilePage(
  props: PageProps<"/players/[id]">,
) {
  const { id: idParam } = await props.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) notFound();

  const player = await prisma.player.findUnique({ where: { id } });
  if (!player) notFound();

  const [playerSeasons, matches] = await Promise.all([
    prisma.playerSeason.findMany({
      where: { playerId: id },
      include: { season: true },
      orderBy: { season: { startDate: "desc" } },
    }),
    prisma.match.findMany({
      where: {
        OR: [
          { appearances: { some: { playerId: id } } },
          { goals: { some: { OR: [{ scorerId: id }, { assistId: id }] } } },
        ],
      },
      include: {
        season: true,
        appearances: { where: { playerId: id } },
        goals: {
          where: { OR: [{ scorerId: id }, { assistId: id }] },
          include: { scorer: true, assist: true },
        },
      },
      orderBy: { date: "desc" },
    }),
  ]);

  // Per-season stats
  const matchesBySeason = new Map<number, typeof matches>();
  for (const m of matches) {
    const arr = matchesBySeason.get(m.seasonId) ?? [];
    arr.push(m);
    matchesBySeason.set(m.seasonId, arr);
  }

  const seasonRows: Array<{
    seasonId: number;
    seasonName: string;
    squadNumber: number | null;
    stats: PlayerStats;
  }> = playerSeasons.map((ps) => {
    const ms = matchesBySeason.get(ps.seasonId) ?? [];
    const { byPlayer } = aggregate(
      ms.map((m) => ({
        ourScore: m.ourScore,
        theirScore: m.theirScore,
        competition: m.competition,
        appearances: m.appearances,
        goals: m.goals,
      })),
    );
    return {
      seasonId: ps.seasonId,
      seasonName: ps.season.name,
      squadNumber: ps.squadNumber,
      stats: byPlayer.get(id) ?? emptyPlayerStats(id),
    };
  });

  // Career totals (everywhere the player appears, even outside playerSeasons)
  const career = matches.reduce<PlayerStats>(
    (acc, m) => {
      const { byPlayer } = aggregate([m]);
      const s = byPlayer.get(id);
      return s ? add(acc, s) : acc;
    },
    emptyPlayerStats(id),
  );

  const recent = matches.slice(0, 10);

  return (
    <div>
      <PageHeading
        title={`${player.firstName} ${player.lastName}`}
        subtitle={[
          player.preferredPosition,
          player.dob ? `DOB ${formatDate(player.dob)}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        action={
          <div className="flex gap-3 text-sm text-zinc-600 dark:text-zinc-400">
            <Link
              href={`/players/${player.id}/edit`}
              className="hover:text-foreground"
            >
              Edit
            </Link>
            <Link href="/players" className="hover:text-foreground">
              All players
            </Link>
          </div>
        }
      />

      {player.notes ? (
        <p className="mb-6 text-sm italic text-zinc-600 dark:text-zinc-400">
          {player.notes}
        </p>
      ) : null}

      <section className="mb-8">
        <h2 className="text-sm font-semibold mb-3">Career</h2>
        <CareerCards stats={career} />
      </section>

      {seasonRows.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold mb-3">By season</h2>
          <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                <tr>
                  <th className="text-left font-medium px-3 py-2">Season</th>
                  <th className="font-medium px-2 py-2 w-12">#</th>
                  <th className="font-medium px-2 py-2 w-14">Apps</th>
                  <th className="font-medium px-2 py-2 w-14">Starts</th>
                  <th className="font-medium px-2 py-2 w-14">Mins</th>
                  <th className="font-medium px-2 py-2 w-14">G</th>
                  <th className="font-medium px-2 py-2 w-14">A</th>
                  <th className="font-medium px-2 py-2 w-14">MOTM</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {seasonRows.map((r) => (
                  <tr
                    key={r.seasonId}
                    className="border-t border-black/10 dark:border-white/10"
                  >
                    <td className="font-sans px-3 py-2">
                      <Link
                        href={`/seasons/${r.seasonId}/stats`}
                        className="hover:underline"
                      >
                        {r.seasonName}
                      </Link>
                    </td>
                    <td className="text-center px-2 py-2">
                      {r.squadNumber ?? "—"}
                    </td>
                    <td className="text-center px-2 py-2">
                      {r.stats.appearances}
                    </td>
                    <td className="text-center px-2 py-2">{r.stats.starts}</td>
                    <td className="text-center px-2 py-2">
                      {r.stats.minutes || "—"}
                    </td>
                    <td className="text-center px-2 py-2">{r.stats.goals}</td>
                    <td className="text-center px-2 py-2">{r.stats.assists}</td>
                    <td className="text-center px-2 py-2">{r.stats.motms}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold mb-3">Recent matches</h2>
          <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-lg border border-black/10 dark:border-white/10">
            {recent.map((m) => {
              const goals = m.goals.filter((g) => g.scorerId === id && !g.ownGoal).length;
              const assists = m.goals.filter((g) => g.assistId === id).length;
              const ap = m.appearances[0];
              return (
                <li
                  key={m.id}
                  className="flex items-center justify-between px-4 py-3 gap-4"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/matches/${m.id}`}
                      className="font-medium hover:underline"
                    >
                      vs {m.opponent}
                    </Link>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">
                      {formatDate(m.date)} · {m.season.name} ·{" "}
                      {COMPETITION_LABELS[m.competition]} ·{" "}
                      {VENUE_LABELS[m.venue]}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="font-mono tabular-nums">
                      {m.ourScore}–{m.theirScore}
                    </span>
                    <span className="text-zinc-600 dark:text-zinc-400">
                      {goals > 0 ? `${goals}G` : ""}
                      {goals > 0 && assists > 0 ? " " : ""}
                      {assists > 0 ? `${assists}A` : ""}
                      {ap?.motm ? " · MOTM" : ""}
                      {!ap && (goals > 0 || assists > 0) ? " (no app)" : ""}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function CareerCards({ stats }: { stats: PlayerStats }) {
  const items: Array<{ label: string; value: number | string }> = [
    { label: "Apps", value: stats.appearances },
    { label: "Starts", value: stats.starts },
    { label: "Mins", value: stats.minutes || "—" },
    { label: "Goals", value: stats.goals },
    { label: "Assists", value: stats.assists },
    { label: "MOTM", value: stats.motms },
  ];
  return (
    <dl className="grid grid-cols-3 sm:grid-cols-6 gap-2">
      {items.map((it) => (
        <div
          key={it.label}
          className="rounded-md border border-black/10 dark:border-white/10 px-3 py-2 text-center"
        >
          <dt className="text-[10px] uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
            {it.label}
          </dt>
          <dd className="font-mono text-lg tabular-nums">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
