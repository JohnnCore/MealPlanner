'use client';

import { useState } from 'react';

import type { PeriodPreset } from '@/constants/statistics';
import { ALL_FILTER_VALUE, MAX_RANGE_DAYS } from '@/constants/statistics';
import { useStatisticsFilterStore } from '@/stores/statisticsFilterStore';
import type { StatisticsQuery } from '@/types/statistics';
import { toDateKey } from '@/utils/mealPlan';
import { daysInRange, resolvePeriod } from '@/utils/statistics';

import { useStatistics } from './useStatistics';

/**
 * Page-level orchestrator for the statistics dashboard: turns the persisted filters into
 * a concrete query (the range is resolved against the browser's calendar today), runs it,
 * and exposes the derived view state.
 */
export function useStatisticsPage() {
  const filters = useStatisticsFilterStore();
  const today = toDateKey(new Date());

  const range = resolvePeriod(filters.preset, today, {
    from: filters.customFrom,
    to: filters.customTo,
  });

  const rangeError = getRangeError(filters.preset, range);

  const query: StatisticsQuery | null =
    range && !rangeError
      ? {
          ...range,
          today,
          compare: filters.compare,
          mealType: filters.mealType,
          category: filters.category,
          ingredientId: filters.ingredientId,
          recipeId: filters.recipeId,
        }
      : null;

  const { data, isPending, isError, isFetching, refetch } = useStatistics(query);

  const [nutritionEditor, setNutritionEditor] = useState<{
    ingredientId: string;
    name: string;
  } | null>(null);

  const hasActiveFilters = Boolean(
    filters.mealType || filters.category || filters.ingredientId || filters.recipeId,
  );

  const handlePresetChange = (preset: PeriodPreset) => {
    // Switching to "Custom" starts from the range that was on screen rather than empty fields.
    if (preset === 'custom' && range && !filters.customFrom) {
      filters.setCustomRange(range.from, range.to);
    } else {
      filters.setPreset(preset);
    }
  };

  return {
    filters,
    range,
    rangeError,
    hasActiveFilters,
    handlePresetChange,
    data,
    isLoading: query !== null && isPending,
    isError,
    isRefreshing: isFetching && !isPending,
    retry: () => void refetch(),
    isEmpty: data ? data.current.meals.total === 0 : false,
    nutritionEditor,
    openNutritionEditor: setNutritionEditor,
    closeNutritionEditor: () => setNutritionEditor(null),
  };
}

function getRangeError(
  preset: PeriodPreset,
  range: { from: string; to: string } | null,
): string | null {
  if (!range) return preset === 'custom' ? 'Pick a start and an end date.' : null;
  if (daysInRange(range.from, range.to) > MAX_RANGE_DAYS) {
    return `Pick a range of at most ${MAX_RANGE_DAYS} days.`;
  }
  return null;
}

/** Maps a Select value back to an optional filter. */
export function fromSelectValue<T extends string>(value: string): T | undefined {
  return value === ALL_FILTER_VALUE ? undefined : (value as T);
}
