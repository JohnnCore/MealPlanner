import { describe, expect, it } from 'vitest';

import { statisticsQuerySchema } from '@/lib/schemas/statistics';

const VALID = { from: '2026-09-01', to: '2026-09-23', today: '2026-09-23' };

describe('statisticsQuerySchema', () => {
  it('accepts a minimal range and defaults compare to false', () => {
    const result = statisticsQuerySchema.safeParse(VALID);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ ...VALID, compare: false });
  });

  it('parses every filter', () => {
    const result = statisticsQuerySchema.safeParse({
      ...VALID,
      compare: 'true',
      mealType: 'DINNER',
      category: 'MEAT',
      ingredientId: 'ing-1',
      recipeId: 'rec-1',
    });
    expect(result.data).toMatchObject({
      compare: true,
      mealType: 'DINNER',
      category: 'MEAT',
      ingredientId: 'ing-1',
      recipeId: 'rec-1',
    });
  });

  it('treats empty filter values as not set', () => {
    const result = statisticsQuerySchema.safeParse({
      ...VALID,
      mealType: '',
      category: '',
      ingredientId: '',
    });
    expect(result.success).toBe(true);
    expect(result.data?.mealType).toBeUndefined();
    expect(result.data?.ingredientId).toBeUndefined();
  });

  it('accepts a single-day range', () => {
    expect(statisticsQuerySchema.safeParse({ ...VALID, from: '2026-09-23' }).success).toBe(true);
  });

  it('rejects malformed dates, missing fields, unknown enum values and a bad compare flag', () => {
    expect(statisticsQuerySchema.safeParse({ ...VALID, from: '23/09/2026' }).success).toBe(false);
    expect(statisticsQuerySchema.safeParse({ ...VALID, to: '2026-02-30' }).success).toBe(false);
    expect(statisticsQuerySchema.safeParse({ from: VALID.from, to: VALID.to }).success).toBe(false);
    expect(statisticsQuerySchema.safeParse({ ...VALID, mealType: 'BRUNCH' }).success).toBe(false);
    expect(statisticsQuerySchema.safeParse({ ...VALID, compare: 'yes' }).success).toBe(false);
  });

  it('rejects an inverted range', () => {
    const result = statisticsQuerySchema.safeParse({ ...VALID, from: '2026-09-24' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/must not be after/);
  });

  it('caps the range length', () => {
    expect(statisticsQuerySchema.safeParse({ ...VALID, from: '2024-09-23' }).success).toBe(true);
    expect(statisticsQuerySchema.safeParse({ ...VALID, from: '2024-09-22' }).success).toBe(false);
  });
});
