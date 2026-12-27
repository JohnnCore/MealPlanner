import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_PERIOD_PRESET } from '@/constants/statistics';
import type { StatisticsFilterState } from '@/types/state/statistics';
import type { StatisticsFilters } from '@/types/statistics';

const DEFAULT_FILTERS: StatisticsFilters = {
  preset: DEFAULT_PERIOD_PRESET,
  customFrom: '',
  customTo: '',
  compare: false,
};

/**
 * The dashboard's global filters. UI-only state (never server data), kept in
 * `sessionStorage` so they survive navigating away and back within the tab's session but
 * start fresh in a new one.
 */
export const useStatisticsFilterStore = create<StatisticsFilterState>()(
  persist(
    set => ({
      ...DEFAULT_FILTERS,
      setPreset: preset => set({ preset }),
      setCustomRange: (customFrom, customTo) => set({ preset: 'custom', customFrom, customTo }),
      setCompare: compare => set({ compare }),
      setMealType: mealType => set({ mealType }),
      setCategory: category => set({ category }),
      setIngredientId: ingredientId => set({ ingredientId }),
      setRecipeId: recipeId => set({ recipeId }),
      reset: () =>
        set({
          ...DEFAULT_FILTERS,
          mealType: undefined,
          category: undefined,
          ingredientId: undefined,
          recipeId: undefined,
        }),
    }),
    {
      name: 'statistics-filters',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({
        preset,
        customFrom,
        customTo,
        compare,
        mealType,
        category,
        ingredientId,
        recipeId,
      }) => ({
        preset,
        customFrom,
        customTo,
        compare,
        mealType,
        category,
        ingredientId,
        recipeId,
      }),
    },
  ),
);
