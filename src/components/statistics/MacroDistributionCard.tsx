import {
  MACRO_KEYS,
  NUTRIENT_BY_KEY,
  NUTRIENT_COLOR,
  SECONDARY_NUTRIENT_KEYS,
} from '@/constants/statistics';
import type { PeriodStatsDTO } from '@/types/statistics';
import { formatNutrient } from '@/utils/statistics';

interface MacroDistributionCardProps {
  current: PeriodStatsDTO;
}

/** Protein / carbs / fat share of the grams eaten, plus fiber and other nutrients that have data. */
export function MacroDistributionCard({ current }: MacroDistributionCardProps) {
  const macros = MACRO_KEYS.map(key => ({ key, total: current.totals[key] }));
  const macroTotal = macros.reduce((sum, macro) => sum + (macro.total ?? 0), 0);

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-1 font-semibold">Macronutrients</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Share of protein, carbs and fat by weight
      </p>

      {macroTotal > 0 ? (
        <>
          <div
            aria-label="Macronutrient distribution"
            className="mb-4 flex h-4 gap-0.5 overflow-hidden rounded-full"
            role="img"
          >
            {macros.map(({ key, total }) =>
              total ? (
                <div
                  key={key}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  style={{
                    backgroundColor: NUTRIENT_COLOR[key],
                    width: `${(total / macroTotal) * 100}%`,
                  }}
                />
              ) : null,
            )}
          </div>

          <ul className="grid grid-cols-3 gap-3">
            {macros.map(({ key, total }) => (
              <li key={key}>
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-sm"
                    style={{ backgroundColor: NUTRIENT_COLOR[key] }}
                  />
                  {NUTRIENT_BY_KEY[key].label}
                </p>
                <p className="font-semibold">{formatNutrient(key, total)}</p>
                <p className="text-xs text-muted-foreground">
                  {total === null ? 'No data' : `${Math.round((total / macroTotal) * 100)}%`}
                </p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Not enough data — add nutrition values to your ingredients to see the split.
        </p>
      )}

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-4 text-sm">
        {SECONDARY_NUTRIENT_KEYS.map(key => (
          <div key={key} className="flex items-baseline justify-between gap-2">
            <dt className="text-muted-foreground">{NUTRIENT_BY_KEY[key].label}</dt>
            <dd className="font-medium">
              {current.totals[key] === null ? (
                <span className="text-xs font-normal text-muted-foreground">No data</span>
              ) : (
                <>
                  {formatNutrient(key, current.totals[key])}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    ({formatNutrient(key, current.dailyAverage[key])}/day)
                  </span>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
