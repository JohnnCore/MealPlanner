import type { IngredientCategory, MealType, UnitType } from '@prisma/client';

import type { NutrientKey, PeriodPreset } from '@/constants/statistics';
import type { PantryItemDTO } from '@/types/pantry';

/** Inclusive calendar range in `YYYY-MM-DD` keys — plain dates, never moments in time. */
export interface DateRangeDTO {
  from: string;
  to: string;
  /** Number of calendar days in the range (both ends included). */
  days: number;
}

/** `null` = no ingredient in the period carried data for this nutrient (unknown, not zero). */
export type NutrientTotals = Record<NutrientKey, number | null>;

export interface DailyStatsDTO {
  date: string;
  meals: number;
  nutrients: Record<NutrientKey, number>;
}

export interface MealStatsDTO {
  total: number;
  perDay: number;
  byType: Record<MealType, number>;
}

export interface PeriodStatsDTO {
  range: DateRangeDTO;
  /** One entry per calendar day in the range, zero-filled. */
  daily: DailyStatsDTO[];
  totals: NutrientTotals;
  dailyAverage: NutrientTotals;
  meals: MealStatsDTO;
}

/**
 * Ingredient consumption in one unit family — mass, volume and count are never added
 * together, so an ingredient measured in both grams and pieces shows up as two rows.
 */
export interface IngredientUsageDTO {
  ingredientId: string;
  name: string;
  icon: string;
  category: IngredientCategory;
  quantity: number;
  unit: UnitType;
  uses: number;
}

export interface CategoryShareDTO {
  category: IngredientCategory;
  /** Grams consumed — only ingredients logged in g/kg can be compared across categories. */
  grams: number;
  uses: number;
  /** Share of all categorised grams, 0–100. */
  sharePercent: number;
}

export interface IngredientRefDTO {
  ingredientId: string;
  name: string;
  icon: string;
}

/** Why some numbers may be lower than reality — surfaced as a discreet note, never as an error. */
export interface DataGapsDTO {
  /** Consumed in grams, but the ingredient has no nutrition values (editable by its owner). */
  missingNutrition: Array<IngredientRefDTO & { editable: boolean }>;
  /** Consumed in ml/tbsp/pieces — can't be converted to grams without density/weight data. */
  unconvertibleUnits: IngredientRefDTO[];
}

export interface PantryInsightsDTO {
  totalItems: number;
  expiringSoon: PantryItemDTO[];
  longestInPantry: PantryItemDTO[];
}

export interface StatisticsDTO {
  current: PeriodStatsDTO;
  previous: PeriodStatsDTO | null;
  ingredients: IngredientUsageDTO[];
  categories: CategoryShareDTO[];
  dataGaps: DataGapsDTO;
  pantry: PantryInsightsDTO;
}

export interface StatisticsFilterOptionsDTO {
  recipes: Array<{ id: string; title: string }>;
  ingredients: Array<{ id: string; name: string; icon: string }>;
}

/** The parameters `GET /api/statistics` understands. */
export interface StatisticsQuery {
  from: string;
  to: string;
  /** The user's calendar today — anchors the pantry's expiry window. */
  today: string;
  compare: boolean;
  mealType?: MealType;
  category?: IngredientCategory;
  ingredientId?: string;
  recipeId?: string;
}

/** One row of the aggregated consumption query — see `server/statistics/queries.ts`. */
export interface ConsumptionLine {
  date: string;
  mealType: MealType;
  ingredientId: string;
  name: string;
  icon: string;
  category: IngredientCategory;
  ownedByUser: boolean;
  unit: UnitType;
  /** Already scaled by servings eaten / servings in the recipe. */
  quantity: number;
  uses: number;
  /** Per 100 g; `null` when unknown. */
  nutrition: Record<NutrientKey, number | null>;
}

export interface MealCountRow {
  date: string;
  mealType: MealType;
  count: number;
}

export interface StatisticsFilters {
  preset: PeriodPreset;
  customFrom: string;
  customTo: string;
  compare: boolean;
  mealType?: MealType;
  category?: IngredientCategory;
  ingredientId?: string;
  recipeId?: string;
}
