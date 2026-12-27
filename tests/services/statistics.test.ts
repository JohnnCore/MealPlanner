import { describe, expect, it, vi } from 'vitest';

vi.mock('@/server/statistics/queries', () => ({
  getConsumptionLines: vi.fn(),
  getMealCounts: vi.fn(),
  getPantryInsights: vi.fn(),
}));

import { getConsumptionLines, getMealCounts, getPantryInsights } from '@/server/statistics/queries';
import { getStatistics } from '@/services/statistics';
import type { StatisticsQuery } from '@/types/statistics';

const mockLines = vi.mocked(getConsumptionLines);
const mockMeals = vi.mocked(getMealCounts);
const mockPantry = vi.mocked(getPantryInsights);

const QUERY: StatisticsQuery = {
  from: '2026-09-17',
  to: '2026-09-23',
  today: '2026-09-23',
  compare: false,
};

function arrange() {
  mockLines.mockResolvedValue([]);
  mockMeals.mockResolvedValue([]);
  mockPantry.mockResolvedValue({ totalItems: 0, expiringSoon: [], longestInPantry: [] });
}

describe('getStatistics', () => {
  it('queries only the requested period when not comparing', async () => {
    arrange();
    const result = await getStatistics('user-1', QUERY);

    expect(result.previous).toBeNull();
    expect(mockLines).toHaveBeenCalledTimes(1);
    expect(mockLines).toHaveBeenCalledWith({
      userId: 'user-1',
      from: '2026-09-17',
      to: '2026-09-23',
    });
    expect(result.current.range).toEqual({ from: '2026-09-17', to: '2026-09-23', days: 7 });
  });

  it('also loads the equally long previous period when comparing', async () => {
    arrange();
    const result = await getStatistics('user-1', { ...QUERY, compare: true });

    expect(mockLines).toHaveBeenCalledTimes(2);
    expect(mockLines).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', from: '2026-09-10', to: '2026-09-16' }),
    );
    expect(result.previous?.range).toEqual({ from: '2026-09-10', to: '2026-09-16', days: 7 });
  });

  it('passes every filter to the data layer, always scoped to the user', async () => {
    arrange();
    await getStatistics('user-1', {
      ...QUERY,
      compare: true,
      mealType: 'LUNCH',
      category: 'MEAT',
      ingredientId: 'ing-1',
      recipeId: 'rec-1',
    });

    const filters = {
      mealType: 'LUNCH',
      category: 'MEAT',
      ingredientId: 'ing-1',
      recipeId: 'rec-1',
    };
    for (const [call] of [...mockLines.mock.calls, ...mockMeals.mock.calls]) {
      expect(call).toMatchObject({ userId: 'user-1', ...filters });
    }
    expect(mockPantry).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ category: 'MEAT', ingredientId: 'ing-1' }),
      '2026-09-23',
    );
  });

  it('builds the DTO from the aggregated rows', async () => {
    arrange();
    mockLines.mockResolvedValue([
      {
        date: '2026-09-20',
        mealType: 'LUNCH',
        ingredientId: 'chicken',
        name: 'Chicken',
        icon: '🍗',
        category: 'MEAT',
        ownedByUser: true,
        unit: 'GRAM',
        quantity: 200,
        uses: 1,
        nutrition: {
          calories: 165,
          protein: 31,
          carbs: 0,
          fats: 3.6,
          fiber: null,
          sugar: null,
          saturatedFat: null,
          sodium: null,
        },
      },
    ]);
    mockMeals.mockResolvedValue([{ date: '2026-09-20', mealType: 'LUNCH', count: 1 }]);

    const result = await getStatistics('user-1', QUERY);

    expect(result.current.totals.calories).toBe(330);
    expect(result.current.meals.total).toBe(1);
    expect(result.ingredients).toEqual([
      expect.objectContaining({ name: 'Chicken', quantity: 200 }),
    ]);
    expect(result.categories).toEqual([
      expect.objectContaining({ category: 'MEAT', sharePercent: 100 }),
    ]);
  });
});
