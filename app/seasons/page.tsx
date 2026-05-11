import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createSeason, deleteSeason } from "@/lib/actions/seasons";
import { Button, Input, Label, PageHeading } from "@/app/ui";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SeasonsPage() {
  const seasons = await prisma.season.findMany({
    orderBy: { startDate: "desc" },
    include: {
      _count: { select: { matches: true, playerSeasons: true } },
    },
  });

  return (
    <div>
      <PageHeading
        title="Seasons"
        subtitle="One row per season. Create a new one when you start a new year."
      />

      <section className="mb-8 rounded-lg border border-black/10 dark:border-white/10 p-4">
        <h2 className="text-sm font-semibold mb-3">New season</h2>
        <form
          action={createSeason}
          className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto_auto] gap-3 items-end"
        >
          <div className="flex flex-col gap-1">
            <Label>Name</Label>
            <Input
              name="name"
              required
              placeholder="e.g. 2025/26"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Start</Label>
            <Input name="startDate" type="date" required />
          </div>
          <div className="flex flex-col gap-1">
            <Label>End</Label>
            <Input name="endDate" type="date" required />
          </div>
          <Button type="submit">Add season</Button>
        </form>
      </section>

      {seasons.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No seasons yet. Add one above to get started.
        </p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-lg border border-black/10 dark:border-white/10">
          {seasons.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between px-4 py-3 gap-4"
            >
              <div className="min-w-0">
                <Link
                  href={`/seasons/${s.id}`}
                  className="font-medium hover:underline"
                >
                  {s.name}
                </Link>
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  {formatDate(s.startDate)} – {formatDate(s.endDate)} ·{" "}
                  {s._count.playerSeasons} squad ·{" "}
                  {s._count.matches} matches
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={`/seasons/${s.id}/stats`}
                  className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
                >
                  Stats
                </Link>
                <Link
                  href={`/seasons/${s.id}/edit`}
                  className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
                >
                  Edit
                </Link>
                <form action={deleteSeason}>
                  <input type="hidden" name="id" value={s.id} />
                  <Button
                    type="submit"
                    variant="danger"
                    disabled={
                      s._count.matches > 0 || s._count.playerSeasons > 0
                    }
                    title={
                      s._count.matches > 0 || s._count.playerSeasons > 0
                        ? "Remove all matches and squad members first"
                        : "Delete season"
                    }
                  >
                    Delete
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
