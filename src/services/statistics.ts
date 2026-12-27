import type { ConsumptionFilters } from '@/server/statistics/queries';
import { getConsumptionLines, getMealCounts, getPantryInsights } from '@/server/statistics/queries';
import type { PeriodStatsDTO, StatisticsDTO, StatisticsQuery } from '@/types/statistics';
import {
  buildCategoryShares,
  buildIngredientUsage,
  buildPeriodStats,
  findDataGaps,
  previousPeriod,
} from '@/utils/statistics';

async function loadPeriod(filters: ConsumptionFilters) {
  const [lines, mealRows] = await Promise.all([
    getConsumptionLines(filters),
    getMealCounts(filters),
  ]);
  return { lines, stats: buildPeriodStats(filters, lines, mealRows) };
}

/**
 * Everything the statistics dashboard shows for one period (plus the equally long period
 * before it when `compare` is set). The heavy lifting is two aggregate queries per period;
 * the maths lives in `utils/statistics.ts` so every number is derived in exactly one place.
 * `today` is the user's calendar "today" — it anchors the pantry's expiry window.
 */
export async function getStatistics(
  userId: string,
  query: StatisticsQuery,
): Promise<StatisticsDTO> {
  const { from, to, today, compare, ...filters } = query;
  const previous = compare ? previousPeriod({ from, to }) : null;

  const [current, previousPeriodResult, pantry] = await Promise.all([
    loadPeriod({ userId, from, to, ...filters }),
    previous ? loadPeriod({ userId, ...previous, ...filters }) : Promise.resolve(null),
    getPantryInsights(userId, filters, today),
  ]);

  const previousStats: PeriodStatsDTO | null = previousPeriodResult?.stats ?? null;

  return {
    current: current.stats,
    previous: previousStats,
    ingredients: buildIngredientUsage(current.lines),
    categories: buildCategoryShares(current.lines),
    dataGaps: findDataGaps(current.lines),
    pantry,
  };
}
