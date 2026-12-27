import { ArrowDown, ArrowUp, Minus } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  /** Change vs. the previous period in %, or `null` when there's nothing to compare with. */
  deltaPercent?: number | null;
}

/** Direction is conveyed by icon + text, not color — "more" isn't good or bad for a nutrient. */
function Delta({ percent }: { percent: number }) {
  const Icon = percent > 0 ? ArrowUp : percent < 0 ? ArrowDown : Minus;
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
      <Icon aria-hidden="true" className="size-3" />
      {Math.abs(percent).toLocaleString('en-US', { maximumFractionDigits: 1 })}% vs previous period
    </span>
  );
}

export function StatCard({ label, value, hint, deltaPercent }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="mb-1 text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      <div className="mt-1 flex min-h-4 flex-wrap items-center gap-x-2">
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
        {deltaPercent !== undefined && deltaPercent !== null ? (
          <Delta percent={deltaPercent} />
        ) : null}
      </div>
    </div>
  );
}
