import type { IngredientCategory, MealType } from '@prisma/client';

import type { PeriodPreset } from '@/constants/statistics';
import type { StatisticsFilters } from '@/types/statistics';

export interface StatisticsFilterState extends StatisticsFilters {
  setPreset: (preset: PeriodPreset) => void;
  setCustomRange: (from: string, to: string) => void;
  setCompare: (compare: boolean) => void;
  setMealType: (mealType: MealType | undefined) => void;
  setCategory: (category: IngredientCategory | undefined) => void;
  setIngredientId: (ingredientId: string | undefined) => void;
  setRecipeId: (recipeId: string | undefined) => void;
  reset: () => void;
}
