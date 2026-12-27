import type { NutrientKey } from '@/constants/statistics';
import { NUTRIENT_BY_KEY } from '@/constants/statistics';
import type { PeriodStatsDTO } from '@/types/statistics';
import { formatNutrient } from '@/utils/statistics';

import { TrendChart } from './TrendChart';

interface NutrientTrendCardProps {
  nutrient: NutrientKey;
  current: PeriodStatsDTO;
  previous: PeriodStatsDTO | null;
  /** Rendered in the header, e.g. a nutrient picker. */
  action?: React.ReactNode;
}

export function NutrientTrendCard({ nutrient, current, previous, action }: NutrientTrendCardProps) {
  const { label } = NUTRIENT_BY_KEY[nutrient];
  const total = current.totals[nutrient];
  const average = current.dailyAverage[nutrient];

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{label}</h2>
          {total !== null ? (
            <p className="text-sm text-muted-foreground">
              {formatNutrient(nutrient, total)} in total · {formatNutrient(nutrient, average)} per
              day
            </p>
          ) : null}
        </div>
        {action}
      </div>

      {total === null ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Not enough data — none of the ingredients you ate in this period have{' '}
          {label.toLowerCase()} values yet.
        </p>
      ) : (
        <TrendChart
          average={average}
          daily={current.daily}
          nutrient={nutrient}
          previousDaily={previous?.daily}
        />
      )}
    </section>
  );
}
