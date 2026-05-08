import Link from "next/link";
import { notFound } from "next/navigation";
import { Competition, Venue } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { updateMatch } from "@/lib/actions/matches";
import { Button, Input, Label, PageHeading, Select } from "@/app/ui";
import { toDateInputValue } from "@/lib/format";
import { COMPETITION_LABELS, VENUE_LABELS } from "@/lib/match";

export default async function EditMatchPage(
  props: PageProps<"/matches/[id]/edit">,
) {
  const { id: idParam } = await props.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) notFound();

  const [match, seasons] = await Promise.all([
    prisma.match.findUnique({ where: { id }, include: { season: true } }),
    prisma.season.findMany({ orderBy: { startDate: "desc" } }),
  ]);
  if (!match) notFound();

  return (
    <div className="max-w-xl">
      <PageHeading
        title="Edit match"
        subtitle={`${match.season.name} · vs ${match.opponent}`}
      />
      <form action={updateMatch} className="grid grid-cols-2 gap-4">
        <input type="hidden" name="id" value={match.id} />

        <div className="flex flex-col gap-1 col-span-2">
          <Label>Season</Label>
          <Select
            name="seasonId"
            defaultValue={String(match.seasonId)}
            required
          >
            {seasons.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <Label>Date</Label>
          <Input
            name="date"
            type="date"
            defaultValue={toDateInputValue(match.date)}
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <Label>Opponent</Label>
          <Input
            name="opponent"
            defaultValue={match.opponent}
            required
            autoComplete="off"
          />
        </div>

        <div className="flex flex-col gap-1">
          <Label>Venue</Label>
          <Select name="venue" defaultValue={match.venue} required>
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
            defaultValue={match.competition}
            required
          >
            {Object.values(Competition).map((c) => (
              <option key={c} value={c}>
                {COMPETITION_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <Label>Our score</Label>
          <Input
            name="ourScore"
            type="number"
            min={0}
            max={99}
            defaultValue={match.ourScore}
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <Label>Their score</Label>
          <Input
            name="theirScore"
            type="number"
            min={0}
            max={99}
            defaultValue={match.theirScore}
            required
          />
        </div>

        <div className="flex flex-col gap-1 col-span-2">
          <Label>Notes</Label>
          <textarea
            name="notes"
            defaultValue={match.notes ?? ""}
            rows={3}
            className="rounded-md border border-black/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20"
          />
        </div>

        <div className="flex gap-2 col-span-2">
          <Button type="submit">Save</Button>
          <Link
            href="/matches"
            className="inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm border border-black/15 dark:border-white/15 hover:bg-black/[.04] dark:hover:bg-white/[.06]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
