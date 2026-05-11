import Link from "next/link";
import { Position } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createPlayer, deletePlayer } from "@/lib/actions/players";
import { Button, Input, Label, PageHeading, Select } from "@/app/ui";

export const dynamic = "force-dynamic";

export default async function PlayersPage() {
  const players = await prisma.player.findMany({
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    include: {
      _count: {
        select: { appearances: true, goalsScored: true, playerSeasons: true },
      },
    },
  });

  return (
    <div>
      <PageHeading
        title="Players"
        subtitle="The roster across all seasons. Add players here, then assign them to a season's squad."
      />

      <section className="mb-8 rounded-lg border border-black/10 dark:border-white/10 p-4">
        <h2 className="text-sm font-semibold mb-3">New player</h2>
        <form
          action={createPlayer}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div className="flex flex-col gap-1">
            <Label>First name</Label>
            <Input name="firstName" required autoComplete="off" />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Last name</Label>
            <Input name="lastName" required autoComplete="off" />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Date of birth</Label>
            <Input name="dob" type="date" />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Preferred position</Label>
            <Select name="preferredPosition" defaultValue="">
              <option value="">—</option>
              {Object.values(Position).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit">Add player</Button>
        </form>
      </section>

      {players.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No players yet. Add one above.
        </p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-lg border border-black/10 dark:border-white/10">
          {players.map((p) => {
            const totalLinks =
              p._count.appearances + p._count.goalsScored + p._count.playerSeasons;
            return (
              <li
                key={p.id}
                className="flex items-center justify-between px-4 py-3 gap-4"
              >
                <div className="min-w-0">
                  <Link
                    href={`/players/${p.id}`}
                    className="font-medium hover:underline"
                  >
                    {p.firstName} {p.lastName}
                  </Link>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    {p.preferredPosition ?? "—"} ·{" "}
                    {p._count.appearances} apps · {p._count.goalsScored} goals
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/players/${p.id}/edit`}
                    className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
                  >
                    Edit
                  </Link>
                  <form action={deletePlayer}>
                    <input type="hidden" name="id" value={p.id} />
                    <Button
                      type="submit"
                      variant="danger"
                      disabled={totalLinks > 0}
                      title={
                        totalLinks > 0
                          ? "Remove from all squads/matches first"
                          : "Delete player"
                      }
                    >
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
