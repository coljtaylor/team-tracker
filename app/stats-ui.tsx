import type { TeamSummary } from "@/lib/stats";
import { goalDifference, points } from "@/lib/stats";

export function TeamSummaryCards({ summary }: { summary: TeamSummary }) {
  const items: Array<{ label: string; value: string | number }> = [
    { label: "Played", value: summary.played },
    { label: "Won", value: summary.won },
    { label: "Drawn", value: summary.drawn },
    { label: "Lost", value: summary.lost },
    { label: "GF", value: summary.goalsFor },
    { label: "GA", value: summary.goalsAgainst },
    {
      label: "GD",
      value:
        (goalDifference(summary) > 0 ? "+" : "") + goalDifference(summary),
    },
    { label: "Pts", value: points(summary) },
  ];
  return (
    <dl className="grid grid-cols-4 sm:grid-cols-8 gap-2">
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
