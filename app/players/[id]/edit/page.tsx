import Link from "next/link";
import { notFound } from "next/navigation";
import { Position } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { updatePlayer } from "@/lib/actions/players";
import { Button, Input, Label, PageHeading, Select } from "@/app/ui";
import { toDateInputValue } from "@/lib/format";

export default async function EditPlayerPage(
  props: PageProps<"/players/[id]/edit">,
) {
  const { id: idParam } = await props.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) notFound();

  const player = await prisma.player.findUnique({ where: { id } });
  if (!player) notFound();

  return (
    <div className="max-w-md">
      <PageHeading
        title="Edit player"
        subtitle={`${player.firstName} ${player.lastName}`}
      />
      <form action={updatePlayer} className="flex flex-col gap-4">
        <input type="hidden" name="id" value={player.id} />
        <div className="flex flex-col gap-1">
          <Label>First name</Label>
          <Input name="firstName" defaultValue={player.firstName} required />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Last name</Label>
          <Input name="lastName" defaultValue={player.lastName} required />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Date of birth</Label>
          <Input
            name="dob"
            type="date"
            defaultValue={player.dob ? toDateInputValue(player.dob) : ""}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Preferred position</Label>
          <Select
            name="preferredPosition"
            defaultValue={player.preferredPosition ?? ""}
          >
            <option value="">—</option>
            {Object.values(Position).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label>Notes</Label>
          <textarea
            name="notes"
            defaultValue={player.notes ?? ""}
            rows={3}
            className="rounded-md border border-black/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20"
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit">Save</Button>
          <Link
            href="/players"
            className="inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm border border-black/15 dark:border-white/15 hover:bg-black/[.04] dark:hover:bg-white/[.06]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
