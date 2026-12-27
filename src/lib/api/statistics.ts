import type { StatisticsDTO, StatisticsQuery } from '@/types/statistics';

/** Reads only — there is nothing to write on the statistics page. */
export async function fetchStatistics(query: StatisticsQuery): Promise<StatisticsDTO> {
  const params = new URLSearchParams({
    from: query.from,
    to: query.to,
    today: query.today,
    compare: String(query.compare),
  });
  for (const key of ['mealType', 'category', 'ingredientId', 'recipeId'] as const) {
    const value = query[key];
    if (value) params.set(key, value);
  }

  const res = await fetch(`/api/statistics?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to load statistics');
  return res.json();
}
