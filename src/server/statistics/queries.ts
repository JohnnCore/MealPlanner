import type { IngredientCategory, MealType, UnitType } from '@prisma/client';
import { Prisma } from '@prisma/client';

import type { NutrientKey } from '@/constants/statistics';
import { EXPIRING_SOON_DAYS, NUTRIENT_KEYS, PANTRY_HIGHLIGHT_LIMIT } from '@/constants/statistics';
import prisma from '@/lib/prisma';
import { ingredientVisibilityFilter } from '@/server/ingredients/queries';
import { toPantryItemDTO } from '@/server/pantry/queries';
import type {
  ConsumptionLine,
  MealCountRow,
  PantryInsightsDTO,
  StatisticsFilterOptionsDTO,
} from '@/types/statistics';
import { addDaysToKey } from '@/utils/statistics';

export interface ConsumptionFilters {
  userId: string;
  from: string;
  to: string;
  mealType?: MealType;
  category?: IngredientCategory;
  ingredientId?: string;
  recipeId?: string;
}

/**
 * "Consumed" means a planned meal that was cooked (`cookedAt` set) — the only moment the
 * app records that food was actually eaten. `date` is the planner's plain calendar day,
 * so grouping never depends on a time zone. Served by the `[userId, date]` index.
 */
function mealPlanWhere(filters: ConsumptionFilters) {
  const { userId, from, to, mealType, recipeId } = filters;
  return Prisma.sql`
    mp."userId" = ${userId}
    AND mp."cookedAt" IS NOT NULL
    AND mp."date" BETWEEN ${from}::date AND ${to}::date
    ${mealType ? Prisma.sql`AND mp."mealType" = ${mealType}::"MealType"` : Prisma.empty}
    ${recipeId ? Prisma.sql`AND mp."recipeId" = ${recipeId}` : Prisma.empty}`;
}

function ingredientWhere({ category, ingredientId }: ConsumptionFilters) {
  return Prisma.sql`
    ${category ? Prisma.sql`AND i."category" = ${category}::"IngredientCategory"` : Prisma.empty}
    ${ingredientId ? Prisma.sql`AND i."id" = ${ingredientId}` : Prisma.empty}`;
}

interface ConsumptionRow {
  date: string;
  mealType: MealType;
  ingredientId: string;
  name: string;
  icon: string;
  category: IngredientCategory;
  ownedByUser: boolean;
  unit: UnitType;
  quantity: number;
  uses: number;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fats: number | null;
  fiber: number | null;
  sugar: number | null;
  saturatedFat: number | null;
  sodium: number | null;
}

/**
 * Consumed recipe ingredients, aggregated in the database per day, meal type, ingredient
 * and unit. Each recipe line is scaled by `servings eaten / servings in the recipe`, so a
 * half-portion counts half. Recipes are joined even when soft-deleted — history stays.
 */
export async function getConsumptionLines(filters: ConsumptionFilters): Promise<ConsumptionLine[]> {
  const rows = await prisma.$queryRaw<ConsumptionRow[]>`
    SELECT
      to_char(mp."date", 'YYYY-MM-DD') AS "date",
      mp."mealType"::text AS "mealType",
      i."id" AS "ingredientId",
      i."name" AS "name",
      i."icon" AS "icon",
      i."category"::text AS "category",
      (i."createdByUserId" = ${filters.userId}) AS "ownedByUser",
      ri."unit"::text AS "unit",
      SUM(ri."quantity" * mp."servings" / NULLIF(r."servings", 0))::float8 AS "quantity",
      COUNT(DISTINCT mp."id")::int AS "uses",
      i."calories", i."protein", i."carbs", i."fats",
      i."fiber", i."sugar", i."saturatedFat", i."sodium"
    FROM "MealPlan" mp
    JOIN "Recipe" r ON r."id" = mp."recipeId"
    JOIN "RecipeIngredient" ri ON ri."recipeId" = r."id"
    JOIN "Ingredient" i ON i."id" = ri."ingredientId"
    WHERE ${mealPlanWhere(filters)} ${ingredientWhere(filters)}
    GROUP BY mp."date", mp."mealType", i."id", ri."unit"`;

  return rows.map(row => ({
    date: row.date,
    mealType: row.mealType,
    ingredientId: row.ingredientId,
    name: row.name,
    icon: row.icon,
    category: row.category,
    ownedByUser: row.ownedByUser === true,
    unit: row.unit,
    quantity: row.quantity ?? 0,
    uses: row.uses,
    nutrition: Object.fromEntries(NUTRIENT_KEYS.map(key => [key, row[key]])) as Record<
      NutrientKey,
      number | null
    >,
  }));
}

/**
 * Cooked meals per day and meal type. With an ingredient/category filter only meals that
 * actually contain a matching ingredient count, so the meal numbers agree with the rest.
 */
export async function getMealCounts(filters: ConsumptionFilters): Promise<MealCountRow[]> {
  const hasIngredientFilter = Boolean(filters.category || filters.ingredientId);

  return prisma.$queryRaw<MealCountRow[]>`
    SELECT
      to_char(mp."date", 'YYYY-MM-DD') AS "date",
      mp."mealType"::text AS "mealType",
      COUNT(*)::int AS "count"
    FROM "MealPlan" mp
    WHERE ${mealPlanWhere(filters)}
    ${
      hasIngredientFilter
        ? Prisma.sql`AND EXISTS (
            SELECT 1 FROM "RecipeIngredient" ri
            JOIN "Ingredient" i ON i."id" = ri."ingredientId"
            WHERE ri."recipeId" = mp."recipeId" ${ingredientWhere(filters)})`
        : Prisma.empty
    }
    GROUP BY mp."date", mp."mealType"`;
}

/** Current pantry state (not period-bound); only the category/ingredient filters apply. */
export async function getPantryInsights(
  userId: string,
  filters: { category?: IngredientCategory; ingredientId?: string },
  todayKey: string,
): Promise<PantryInsightsDTO> {
  const where: Prisma.PantryItemWhereInput = {
    userId,
    ...(filters.ingredientId ? { ingredientId: filters.ingredientId } : {}),
    ...(filters.category ? { ingredient: { category: filters.category } } : {}),
  };
  const expiringBefore = new Date(
    `${addDaysToKey(todayKey, EXPIRING_SOON_DAYS + 1)}T00:00:00.000Z`,
  );

  const [totalItems, expiringSoon, longestInPantry] = await Promise.all([
    prisma.pantryItem.count({ where }),
    prisma.pantryItem.findMany({
      where: { ...where, expiresAt: { not: null, lt: expiringBefore } },
      include: { ingredient: true },
      orderBy: { expiresAt: 'asc' },
      take: PANTRY_HIGHLIGHT_LIMIT,
    }),
    prisma.pantryItem.findMany({
      where,
      include: { ingredient: true },
      orderBy: { createdAt: 'asc' },
      take: PANTRY_HIGHLIGHT_LIMIT,
    }),
  ]);

  return {
    totalItems,
    expiringSoon: expiringSoon.map(toPantryItemDTO),
    longestInPantry: longestInPantry.map(toPantryItemDTO),
  };
}

/** Options for the recipe/ingredient filters — independent of the active filters so they never shrink. */
export async function getStatisticsFilterOptions(
  userId: string,
): Promise<StatisticsFilterOptionsDTO> {
  const [recipes, ingredients] = await Promise.all([
    prisma.recipe.findMany({
      where: { authorId: userId, deletedAt: null },
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    }),
    prisma.ingredient.findMany({
      where: {
        ...ingredientVisibilityFilter(userId),
        recipeLinks: { some: { recipe: { authorId: userId, deletedAt: null } } },
      },
      select: { id: true, name: true, icon: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return { recipes, ingredients };
}
