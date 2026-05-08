import type { ComponentProps } from "react";

export function Button({
  variant = "primary",
  className = "",
  ...rest
}: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "danger" }) {
  const base =
    "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
  const styles = {
    primary: "bg-foreground text-background hover:opacity-90",
    secondary:
      "border border-black/15 dark:border-white/15 hover:bg-black/[.04] dark:hover:bg-white/[.06]",
    danger:
      "border border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10",
  };
  return (
    <button {...rest} className={`${base} ${styles[variant]} ${className}`} />
  );
}

export function Input({ className = "", ...rest }: ComponentProps<"input">) {
  return (
    <input
      {...rest}
      className={`rounded-md border border-black/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20 ${className}`}
    />
  );
}

export function Select({
  className = "",
  children,
  ...rest
}: ComponentProps<"select">) {
  return (
    <select
      {...rest}
      className={`rounded-md border border-black/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20 ${className}`}
    >
      {children}
    </select>
  );
}

export function Label({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400 ${className}`}
    >
      {children}
    </label>
  );
}

export function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
