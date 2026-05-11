import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  addToSquad,
  removeFromSquad,
  updateSquadEntry,
} from "@/lib/actions/squad";
import { Button, Input, Label, PageHeading, Select } from "@/app/ui";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SeasonSquadPage(
  props: PageProps<"/seasons/[id]">,
) {
  const { id: idParam } = await props.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) notFound();

  const season = await prisma.season.findUnique({ where: { id } });
  if (!season) notFound();

  const [squad, availablePlayers] = await Promise.all([
    prisma.playerSeason.findMany({
      where: { seasonId: id },
      include: { player: true },
      orderBy: [{ active: "desc" }, { squadNumber: "asc" }],
    }),
    prisma.player.findMany({
      where: { playerSeasons: { none: { seasonId: id } } },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
  ]);

  return (
    <div>
      <PageHeading
        title={season.name}
        subtitle={`Squad · ${formatDate(season.startDate)} – ${formatDate(season.endDate)}`}
        action={
          <div className="flex gap-3 text-sm text-zinc-600 dark:text-zinc-400">
            <Link
              href={`/seasons/${season.id}/stats`}
              className="hover:text-foreground"
            >
              Stats →
            </Link>
            <Link href="/seasons" className="hover:text-foreground">
              All seasons
            </Link>
          </div>
        }
      />

      <section className="mb-8 rounded-lg border border-black/10 dark:border-white/10 p-4">
        <h2 className="text-sm font-semibold mb-3">Add to squad</h2>
        {availablePlayers.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            All players are already in this squad.{" "}
            <Link href="/players" className="underline">
              Add a new player first
            </Link>
            .
          </p>
        ) : (
          <form
            action={addToSquad}
            className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3 items-end"
          >
            <input type="hidden" name="seasonId" value={season.id} />
            <div className="flex flex-col gap-1">
              <Label>Player</Label>
              <Select name="playerId" required defaultValue="">
                <option value="" disabled>
                  Choose a player
                </option>
                {availablePlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName}
                    {p.preferredPosition ? ` (${p.preferredPosition})` : ""}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label>Squad #</Label>
              <Input
                name="squadNumber"
                type="number"
                min={1}
                max={999}
                className="w-24"
              />
            </div>
            <Button type="submit">Add</Button>
          </form>
        )}
      </section>

      {squad.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No players in the squad yet.
        </p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-lg border border-black/10 dark:border-white/10">
          {squad.map((ps) => (
            <li key={ps.id} className="px-4 py-3">
              <form
                action={updateSquadEntry}
                className="flex items-center gap-3 flex-wrap"
              >
                <input type="hidden" name="id" value={ps.id} />
                <input type="hidden" name="seasonId" value={season.id} />
                <div className="min-w-[12rem] flex-1">
                  <Link
                    href={`/players/${ps.player.id}`}
                    className="font-medium hover:underline"
                  >
                    {ps.player.firstName} {ps.player.lastName}
                  </Link>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    {ps.player.preferredPosition ?? "—"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="!normal-case !tracking-normal !text-xs">
                    #
                  </Label>
                  <Input
                    name="squadNumber"
                    type="number"
                    min={1}
                    max={999}
                    defaultValue={ps.squadNumber ?? ""}
                    className="w-20"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={ps.active}
                  />
                  Active
                </label>
                <Button type="submit" variant="secondary">
                  Save
                </Button>
              </form>
              <form action={removeFromSquad} className="mt-2">
                <input type="hidden" name="id" value={ps.id} />
                <input type="hidden" name="seasonId" value={season.id} />
                <Button type="submit" variant="danger">
                  Remove from squad
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
