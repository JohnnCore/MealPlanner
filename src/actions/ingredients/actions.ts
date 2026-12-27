'use server';

import { requireUserId } from '@/lib/auth-server';
import { ingredientNutritionSchema } from '@/lib/schemas/ingredients';
import { updateOwnIngredientNutrition } from '@/server/ingredients/mutations';
import type { ActionResult } from '@/types/action';

/** Sets the nutrition (per 100 g) of an ingredient the user created. */
export async function updateIngredientNutritionAction(
  ingredientId: string,
  input: unknown,
): Promise<ActionResult<null>> {
  const userId = await requireUserId();

  const parsed = ingredientNutritionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid nutrition data' };
  }

  const updated = await updateOwnIngredientNutrition(ingredientId, userId, parsed.data);
  if (!updated) return { error: 'Only ingredients you created can be edited' };

  return { success: true, data: null };
}
