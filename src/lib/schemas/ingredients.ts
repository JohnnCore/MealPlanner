import * as z from 'zod';

import type { NutrientKey } from '@/constants/statistics';
import { NUTRIENT_KEYS, NUTRIENT_MAX_PER_100G } from '@/constants/statistics';

const nutrientValue = (key: NutrientKey) =>
  z
    .number()
    .min(0, 'Values cannot be negative')
    .max(
      NUTRIENT_MAX_PER_100G[key],
      `Too high for 100 g of food (max ${NUTRIENT_MAX_PER_100G[key]})`,
    )
    .nullable();

/** Nutrition per 100 g; `null` clears a value (unknown), `0` is a real zero. */
export const ingredientNutritionSchema = z.object(
  Object.fromEntries(NUTRIENT_KEYS.map(key => [key, nutrientValue(key)])) as Record<
    NutrientKey,
    ReturnType<typeof nutrientValue>
  >,
);

export type IngredientNutritionInput = z.infer<typeof ingredientNutritionSchema>;
