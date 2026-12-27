import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { requireApiUserId } from '@/lib/auth-server';
import { statisticsQuerySchema } from '@/lib/schemas/statistics';
import { getStatistics } from '@/services/statistics';

/**
 * GET /api/statistics?from&to&today&compare&mealType&category&ingredientId&recipeId
 * Consumption statistics for the authenticated user over an inclusive `YYYY-MM-DD` range.
 * `from`/`to` are the user's own calendar days (the browser resolves "last 7 days" etc.),
 * so no time-zone conversion happens on the server.
 */
export async function GET(request: NextRequest) {
  const userId = await requireApiUserId();
  if (userId instanceof NextResponse) return userId;

  const parsed = statisticsQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid statistics query' },
      { status: 400 },
    );
  }

  return NextResponse.json(await getStatistics(userId, parsed.data));
}
