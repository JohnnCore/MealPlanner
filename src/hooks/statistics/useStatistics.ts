import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { updateIngredientNutritionAction } from '@/actions/ingredients/actions';
import { queryKeys } from '@/constants/queryKeys';
import { fetchStatistics } from '@/lib/api/statistics';
import type { IngredientNutritionInput } from '@/lib/schemas/ingredients';
import type { StatisticsQuery } from '@/types/statistics';
import { unwrapAction } from '@/utils/action';

/**
 * `enabled` stays false until the user's own date range is known — the range depends on
 * the browser's calendar "today", which a Server Component can't know. `keepPreviousData`
 * keeps the old charts on screen while a filter change refetches.
 */
export function useStatistics(query: StatisticsQuery | null) {
  return useQuery({
    queryKey: queryKeys.statistics.query(query ?? { from: '', to: '', today: '', compare: false }),
    queryFn: () => fetchStatistics(query as StatisticsQuery),
    enabled: query !== null,
    placeholderData: keepPreviousData,
  });
}

export function useUpdateIngredientNutrition() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      ingredientId,
      ...nutrition
    }: IngredientNutritionInput & { ingredientId: string }) =>
      unwrapAction(updateIngredientNutritionAction(ingredientId, nutrition)),
    meta: { successMessage: 'Nutrition saved', errorMessage: 'Failed to save nutrition' },
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.statistics.all }),
  });
}
