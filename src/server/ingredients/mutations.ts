import type { IngredientCategory } from '@prisma/client';

import type { NutrientKey } from '@/constants/statistics';
import prisma from '@/lib/prisma';
import { findVisibleIngredientByName } from '@/server/ingredients/queries';

/**
 * Reuses a case-insensitive match within the user's visible scope (global or their own)
 * if one exists, otherwise creates a new ingredient scoped privately to this user —
 * user-created ingredients never land in the shared (`createdByUserId: null`) bucket.
 */
export async function findOrCreateIngredientForUser(
  userId: string,
  data: { name: string; category: IngredientCategory; icon: string },
) {
  const existing = await findVisibleIngredientByName(data.name, userId);
  if (existing) return existing;

  return prisma.ingredient.create({
    data: {
      name: data.name,
      category: data.category,
      icon: data.icon,
      createdByUserId: userId,
    },
  });
}

/**
 * Sets an ingredient's nutrition per 100 g. Scoped to ingredients the user created — the
 * shared catalogue (`createdByUserId: null`) and other users' ingredients are never
 * touched. Returns `false` when nothing matched.
 */
export async function updateOwnIngredientNutrition(
  id: string,
  userId: string,
  nutrition: Record<NutrientKey, number | null>,
): Promise<boolean> {
  const { count } = await prisma.ingredient.updateMany({
    where: { id, createdByUserId: userId },
    data: nutrition,
  });
  return count > 0;
}
