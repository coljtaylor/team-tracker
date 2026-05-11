import Link from "next/link";
import { notFound } from "next/navigation";
import { Position, Venue } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  addAppearance,
  addGoal,
  deleteGoal,
  removeAppearance,
  updateAppearance,
} from "@/lib/actions/match-detail";
import { Button, Input, Label, PageHeading, Select } from "@/app/ui";
import { formatDate } from "@/lib/format";
import {
  COMPETITION_LABELS,
  resultClass,
  resultOf,
  VENUE_LABELS,
} from "@/lib/match";

export const dynamic = "force-dynamic";

function fullName(p: { firstName: string; lastName: string }) {
  return `${p.firstName} ${p.lastName}`;
}

export default async function MatchDetailPage(
  props: PageProps<"/matches/[id]">,
) {
  const { id: idParam } = await props.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) notFound();

  const match = await prisma.match.findUnique({
    where: { id },
    include: {
      season: true,
      appearances: {
        include: { player: true },
        orderBy: [{ player: { lastName: "asc" } }, { player: { firstName: "asc" } }],
      },
      goals: {
        include: { scorer: true, assist: true },
        orderBy: [{ minute: "asc" }, { id: "asc" }],
      },
    },
  });
  if (!match) notFound();

  const seasonSquad = await prisma.playerSeason.findMany({
    where: { seasonId: match.seasonId, active: true },
    include: { player: true },
    orderBy: [{ squadNumber: "asc" }, { player: { lastName: "asc" } }],
  });

  const appearancePlayerIds = new Set(match.appearances.map((a) => a.playerId));
  const availableForMatch = seasonSquad.filter(
    (ps) => !appearancePlayerIds.has(ps.playerId),
  );

  const result = resultOf(match.ourScore, match.theirScore);
  const motmAppearance = match.appearances.find((a) => a.motm);
  const heading =
    match.venue === Venue.HOME
      ? `vs ${match.opponent}`
      : match.venue === Venue.AWAY
        ? `at ${match.opponent}`
        : `${match.opponent} (neutral)`;

  return (
    <div>
      <PageHeading
        title={heading}
        subtitle={`${formatDate(match.date)} · ${match.season.name} · ${COMPETITION_LABELS[match.competition]}`}
        action={
          <Link
            href="/matches"
            className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
          >
            ← All matches
          </Link>
        }
      />

      <section className="mb-8 rounded-lg border border-black/10 dark:border-white/10 p-4 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center justify-center w-9 h-9 rounded-md text-sm font-bold border ${resultClass(result)}`}
          >
            {result}
          </span>
          <span className="font-mono text-2xl tabular-nums">
            {match.ourScore} – {match.theirScore}
          </span>
        </div>
        <div className="text-sm text-zinc-600 dark:text-zinc-400 flex-1 min-w-[12rem]">
          {VENUE_LABELS[match.venue]} · {match.appearances.length} player
          {match.appearances.length === 1 ? "" : "s"} ·{" "}
          {match.goals.length} goal{match.goals.length === 1 ? "" : "s"} recorded
          {motmAppearance ? (
            <>
              {" · MOTM "}
              <span className="font-medium text-foreground">
                {fullName(motmAppearance.player)}
              </span>
            </>
          ) : null}
          {match.notes ? (
            <p className="mt-2 italic">{match.notes}</p>
          ) : null}
        </div>
        <Link
          href={`/matches/${match.id}/edit`}
          className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
        >
          Edit details →
        </Link>
      </section>

      {/* SQUAD */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-3">Squad</h2>

        {seasonSquad.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This season has no active squad members.{" "}
            <Link href={`/seasons/${match.seasonId}`} className="underline">
              Add players to the season squad
            </Link>{" "}
            first.
          </p>
        ) : (
          <>
            {availableForMatch.length > 0 && (
              <div className="mb-4 rounded-lg border border-black/10 dark:border-white/10 p-4">
                <h3 className="text-sm font-semibold mb-3">Add to match squad</h3>
                <form
                  action={addAppearance}
                  className="flex items-end gap-3 flex-wrap"
                >
                  <input type="hidden" name="matchId" value={match.id} />
                  <div className="flex flex-col gap-1 flex-1 min-w-[12rem]">
                    <Label>Player</Label>
                    <Select name="playerId" defaultValue="" required>
                      <option value="" disabled>
                        Choose a player
                      </option>
                      {availableForMatch.map((ps) => (
                        <option key={ps.id} value={ps.playerId}>
                          {ps.squadNumber ? `#${ps.squadNumber} ` : ""}
                          {fullName(ps.player)}
                          {ps.player.preferredPosition
                            ? ` (${ps.player.preferredPosition})`
                            : ""}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button type="submit">Add</Button>
                </form>
              </div>
            )}

            {match.appearances.length === 0 ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                No players selected for this match yet.
              </p>
            ) : (
              <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-lg border border-black/10 dark:border-white/10">
                {match.appearances.map((a) => (
                  <li key={a.id} className="px-4 py-3">
                    <form
                      action={updateAppearance}
                      className="flex items-center gap-3 flex-wrap"
                    >
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="matchId" value={match.id} />
                      <div className="min-w-[10rem] flex-1">
                        <div className="font-medium">{fullName(a.player)}</div>
                        <div className="text-xs text-zinc-600 dark:text-zinc-400">
                          {a.player.preferredPosition ?? "—"}
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="started"
                          defaultChecked={a.started}
                        />
                        Started
                      </label>
                      <div className="flex items-center gap-2">
                        <Label className="!normal-case !tracking-normal !text-xs">
                          Mins
                        </Label>
                        <Input
                          name="minutes"
                          type="number"
                          min={0}
                          max={200}
                          defaultValue={a.minutes ?? ""}
                          className="w-20"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="!normal-case !tracking-normal !text-xs">
                          Pos
                        </Label>
                        <Select
                          name="position"
                          defaultValue={a.position ?? ""}
                          className="w-24"
                        >
                          <option value="">—</option>
                          {Object.values(Position).map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="motm"
                          defaultChecked={a.motm}
                        />
                        MOTM
                      </label>
                      <Button type="submit" variant="secondary">
                        Save
                      </Button>
                    </form>
                    <form action={removeAppearance} className="mt-2">
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="matchId" value={match.id} />
                      <Button type="submit" variant="danger">
                        Remove
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      {/* GOALS */}
      <section>
        <h2 className="text-lg font-semibold mb-3">Goals</h2>

        {match.appearances.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Add players to the match squad above before recording goals.
          </p>
        ) : (
          <div className="mb-4 rounded-lg border border-black/10 dark:border-white/10 p-4">
            <h3 className="text-sm font-semibold mb-3">Record a goal</h3>
            <form
              action={addGoal}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end"
            >
              <input type="hidden" name="matchId" value={match.id} />
              <div className="flex flex-col gap-1">
                <Label>Minute</Label>
                <Input
                  name="minute"
                  type="number"
                  min={0}
                  max={200}
                  className="w-24"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Scorer</Label>
                <Select name="scorerKey" defaultValue="" required>
                  <option value="" disabled>
                    Choose
                  </option>
                  {match.appearances.map((a) => (
                    <option key={a.id} value={a.playerId}>
                      {fullName(a.player)}
                    </option>
                  ))}
                  <option value="OG">Own goal (opposition)</option>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <Label>Assist</Label>
                <Select name="assistId" defaultValue="">
                  <option value="">— none</option>
                  {match.appearances.map((a) => (
                    <option key={a.id} value={a.playerId}>
                      {fullName(a.player)}
                    </option>
                  ))}
                </Select>
              </div>
              <Button type="submit">Add goal</Button>
            </form>
          </div>
        )}

        {match.goals.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No goals recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-lg border border-black/10 dark:border-white/10">
            {match.goals.map((g) => (
              <li
                key={g.id}
                className="flex items-center justify-between px-4 py-3 gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-sm tabular-nums w-10 text-zinc-600 dark:text-zinc-400">
                    {g.minute != null ? `${g.minute}'` : "—"}
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium">
                      {g.ownGoal ? (
                        <span className="text-zinc-600 dark:text-zinc-400">
                          Own goal ({match.opponent})
                        </span>
                      ) : g.scorer ? (
                        fullName(g.scorer)
                      ) : (
                        "Unknown"
                      )}
                    </div>
                    {g.assist && !g.ownGoal ? (
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        Assist: {fullName(g.assist)}
                      </div>
                    ) : null}
                  </div>
                </div>
                <form action={deleteGoal}>
                  <input type="hidden" name="id" value={g.id} />
                  <input type="hidden" name="matchId" value={match.id} />
                  <Button type="submit" variant="danger">
                    Delete
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
