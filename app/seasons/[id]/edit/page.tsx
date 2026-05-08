import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { updateSeason } from "@/lib/actions/seasons";
import { Button, Input, Label, PageHeading } from "@/app/ui";
import { toDateInputValue } from "@/lib/format";

export default async function EditSeasonPage(
  props: PageProps<"/seasons/[id]/edit">,
) {
  const { id: idParam } = await props.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) notFound();

  const season = await prisma.season.findUnique({ where: { id } });
  if (!season) notFound();

  return (
    <div className="max-w-md">
      <PageHeading title="Edit season" subtitle={season.name} />
      <form action={updateSeason} className="flex flex-col gap-4">
        <input type="hidden" name="id" value={season.id} />
        <div className="flex flex-col gap-1">
          <Label>Name</Label>
          <Input name="name" defaultValue={season.name} required />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Start</Label>
          <Input
            name="startDate"
            type="date"
            defaultValue={toDateInputValue(season.startDate)}
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label>End</Label>
          <Input
            name="endDate"
            type="date"
            defaultValue={toDateInputValue(season.endDate)}
            required
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit">Save</Button>
          <Link
            href="/seasons"
            className="inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm border border-black/15 dark:border-white/15 hover:bg-black/[.04] dark:hover:bg-white/[.06]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
