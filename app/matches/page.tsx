import Link from "next/link";
import { Competition, Venue } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createMatch, deleteMatch } from "@/lib/actions/matches";
import { Button, Input, Label, PageHeading, Select } from "@/app/ui";
import { formatDate } from "@/lib/format";
import {
  COMPETITION_LABELS,
  resultClass,
  resultOf,
  VENUE_LABELS,
} from "@/lib/match";
import SeasonAutoSubmit from "./season-auto-submit";

export const dynamic = "force-dynamic";

export default async function MatchesPage(props: PageProps<"/matches">) {
  const sp = await props.searchParams;
  const seasonParam = sp.season;
  const seasonFilter =
    typeof seasonParam === "string" && seasonParam !== "" ? Number(seasonParam) : null;

  const seasons = await prisma.season.findMany({
    orderBy: { startDate: "desc" },
  });

  if (seasons.length === 0) {
    return (
      <div>
        <PageHeading title="Matches" />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          You need to{" "}
          <Link href="/seasons" className="underline">
            create a season
          </Link>{" "}
          before adding matches.
        </p>
      </div>
    );
  }

  const activeSeasonId =
    seasonFilter && seasons.some((s) => s.id === seasonFilter)
      ? seasonFilter
      : seasons[0].id;

  const matches = await prisma.match.findMany({
    where: { seasonId: activeSeasonId },
    orderBy: { date: "desc" },
    include: { season: true },
  });

  return (
    <div>
      <PageHeading
        title="Matches"
        subtitle="Record results match-by-match. Goals and assists are added per match in the next step."
        action={
          <form className="flex items-center gap-2">
            <Label className="!normal-case !tracking-normal !text-xs">
              Season
            </Label>
            <Select name="season" defaultValue={String(activeSeasonId)}>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <noscript>
              <Button type="submit" variant="secondary">
                Apply
              </Button>
            </noscript>
            <SeasonAutoSubmit />
          </form>
        }
      />

      <section className="mb-8 rounded-lg border border-black/10 dark:border-white/10 p-4">
        <h2 className="text-sm font-semibold mb-3">New match</h2>
        <form
          action={createMatch}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 items-end"
        >
          <div className="flex flex-col gap-1">
            <Label>Season</Label>
            <Select name="seasonId" defaultValue={String(activeSeasonId)} required>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label>Date</Label>
            <Input name="date" type="date" required />
          </div>
          <div className="flex flex-col gap-1 col-span-2 sm:col-span-1">
            <Label>Opponent</Label>
            <Input name="opponent" required autoComplete="off" />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Venue</Label>
            <Select name="venue" defaultValue={Venue.HOME} required>
              {Object.values(Venue).map((v) => (
                <option key={v} value={v}>
                  {VENUE_LABELS[v]}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label>Competition</Label>
            <Select
              name="competition"
              defaultValue={Competition.LEAGUE}
              required
            >
              {Object.values(Competition).map((c) => (
                <option key={c} value={c}>
                  {COMPETITION_LABELS[c]}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex gap-2">
            <div className="flex flex-col gap-1">
              <Label>Us</Label>
              <Input
                name="ourScore"
                type="number"
                min={0}
                max={99}
                defaultValue={0}
                required
                className="w-16"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Them</Label>
              <Input
                name="theirScore"
                type="number"
                min={0}
                max={99}
                defaultValue={0}
                required
                className="w-16"
              />
            </div>
          </div>
          <Button type="submit">Add match</Button>
        </form>
      </section>

      {matches.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No matches yet for this season.
        </p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-lg border border-black/10 dark:border-white/10">
          {matches.map((m) => {
            const result = resultOf(m.ourScore, m.theirScore);
            return (
              <li
                key={m.id}
                className="flex items-center justify-between px-4 py-3 gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-xs font-bold border ${resultClass(result)}`}
                    title={
                      result === "W"
                        ? "Won"
                        : result === "L"
                          ? "Lost"
                          : "Drew"
                    }
                  >
                    {result}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/matches/${m.id}/edit`}
                      className="font-medium hover:underline"
                    >
                      {m.venue === Venue.HOME ? "vs" : "at"} {m.opponent}
                    </Link>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">
                      {formatDate(m.date)} · {COMPETITION_LABELS[m.competition]} ·{" "}
                      {VENUE_LABELS[m.venue]}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-base tabular-nums">
                    {m.ourScore}–{m.theirScore}
                  </span>
                  <Link
                    href={`/matches/${m.id}/edit`}
                    className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
                  >
                    Edit
                  </Link>
                  <form action={deleteMatch}>
                    <input type="hidden" name="id" value={m.id} />
                    <Button type="submit" variant="danger">
                      Delete
                    </Button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
