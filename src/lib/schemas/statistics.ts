import { IngredientCategory, MealType } from '@prisma/client';
import * as z from 'zod';

import { MAX_RANGE_DAYS } from '@/constants/statistics';
import { daysInRange } from '@/utils/statistics';

const dateKey = z.iso.date();

/** Query string of `GET /api/statistics`. Empty strings count as "not set". */
export const statisticsQuerySchema = z
  .object({
    from: dateKey,
    to: dateKey,
    today: dateKey,
    compare: z
      .enum(['true', 'false'])
      .optional()
      .transform(value => value === 'true'),
    mealType: z.preprocess(v => v || undefined, z.nativeEnum(MealType).optional()),
    category: z.preprocess(v => v || undefined, z.nativeEnum(IngredientCategory).optional()),
    ingredientId: z.preprocess(v => v || undefined, z.string().min(1).optional()),
    recipeId: z.preprocess(v => v || undefined, z.string().min(1).optional()),
  })
  .refine(data => data.from <= data.to, { message: 'Start date must not be after end date' })
  .refine(data => data.from > data.to || daysInRange(data.from, data.to) <= MAX_RANGE_DAYS, {
    message: `Range can be at most ${MAX_RANGE_DAYS} days`,
  });
