import { describe, expect, it } from 'vitest';

import type { ConsumptionLine } from '@/types/statistics';
import {
  addDaysToKey,
  buildCategoryShares,
  buildIngredientUsage,
  buildPeriodStats,
  daysInRange,
  enumerateDateKeys,
  evenTickIndices,
  findDataGaps,
  formatNutrient,
  lineNutrients,
  niceCeil,
  percentChange,
  previousPeriod,
  resolvePeriod,
  sortIngredientUsage,
  toGrams,
} from '@/utils/statistics';

const NO_NUTRITION = {
  calories: null,
  protein: null,
  carbs: null,
  fats: null,
  fiber: null,
  sugar: null,
  saturatedFat: null,
  sodium: null,
};

/** Chicken breast per 100 g. */
const CHICKEN = { ...NO_NUTRITION, calories: 165, protein: 31, carbs: 0, fats: 3.6 };
const RICE = { ...NO_NUTRITION, calories: 130, protein: 2.7, carbs: 28, fats: 0.3, fiber: 0.4 };

function line(overrides: Partial<ConsumptionLine> = {}): ConsumptionLine {
  return {
    date: '2026-09-21',
    mealType: 'LUNCH',
    ingredientId: 'chicken',
    name: 'Chicken',
    icon: '🍗',
    category: 'MEAT',
    ownedByUser: true,
    unit: 'GRAM',
    quantity: 100,
    uses: 1,
    nutrition: CHICKEN,
    ...overrides,
  };
}

describe('date keys', () => {
  it('adds days across month, year and leap-day boundaries', () => {
    expect(addDaysToKey('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDaysToKey('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDaysToKey('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('is unaffected by daylight-saving changes', () => {
    // Europe/Lisbon springs forward on 2026-03-29 — a 23-hour local day.
    expect(addDaysToKey('2026-03-28', 2)).toBe('2026-03-30');
    expect(daysInRange('2026-03-28', '2026-03-30')).toBe(3);
  });

  it('counts a single day as a one-day range and enumerates every day', () => {
    expect(daysInRange('2026-09-21', '2026-09-21')).toBe(1);
    expect(enumerateDateKeys('2026-09-29', '2026-10-02')).toEqual([
      '2026-09-29',
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
    ]);
  });
});

describe('resolvePeriod', () => {
  const today = '2026-09-23';

  it('resolves the fixed presets relative to the user’s today', () => {
    expect(resolvePeriod('today', today)).toEqual({ from: today, to: today });
    expect(resolvePeriod('last7', today)).toEqual({ from: '2026-09-17', to: today });
    expect(resolvePeriod('last30', today)).toEqual({ from: '2026-08-25', to: today });
    expect(resolvePeriod('thisYear', today)).toEqual({ from: '2026-01-01', to: today });
  });

  it('covers three calendar months for "last 3 months"', () => {
    expect(resolvePeriod('last3Months', today)).toEqual({ from: '2026-06-24', to: today });
  });

  it('clamps the month arithmetic when the earlier month is shorter', () => {
    expect(resolvePeriod('last3Months', '2026-05-31')).toEqual({
      from: '2026-03-01',
      to: '2026-05-31',
    });
    expect(resolvePeriod('last3Months', '2026-03-31')).toEqual({
      from: '2026-01-01',
      to: '2026-03-31',
    });
  });

  it('accepts a valid custom range and rejects an incomplete or inverted one', () => {
    expect(resolvePeriod('custom', today, { from: '2026-09-01', to: '2026-09-10' })).toEqual({
      from: '2026-09-01',
      to: '2026-09-10',
    });
    expect(resolvePeriod('custom', today, { from: '', to: '2026-09-10' })).toBeNull();
    expect(resolvePeriod('custom', today, { from: '2026-09-10', to: '2026-09-01' })).toBeNull();
    expect(resolvePeriod('custom', today)).toBeNull();
  });

  it('builds the previous period as the equally long range right before', () => {
    expect(previousPeriod({ from: '2026-09-17', to: '2026-09-23' })).toEqual({
      from: '2026-09-10',
      to: '2026-09-16',
    });
    expect(previousPeriod({ from: '2026-09-23', to: '2026-09-23' })).toEqual({
      from: '2026-09-22',
      to: '2026-09-22',
    });
  });
});

describe('toGrams / lineNutrients', () => {
  it('converts mass units and refuses volume and count units', () => {
    expect(toGrams(1.5, 'KILOGRAM')).toBe(1500);
    expect(toGrams(200, 'GRAM')).toBe(200);
    expect(toGrams(2, 'TABLESPOON')).toBeNull();
    expect(toGrams(3, 'PIECE')).toBeNull();
  });

  it('computes nutrients from grams and per-100 g values', () => {
    const nutrients = lineNutrients(line({ quantity: 200 }));
    expect(nutrients.calories).toBeCloseTo(330);
    expect(nutrients.protein).toBeCloseTo(62);
    expect(nutrients.carbs).toBe(0);
    expect(nutrients.fats).toBeCloseTo(7.2);
  });

  it('reports unknown as null, never zero', () => {
    const nutrients = lineNutrients(line({ nutrition: CHICKEN }));
    expect(nutrients.fiber).toBeNull();
    expect(lineNutrients(line({ unit: 'PIECE' })).calories).toBeNull();
  });

  it('keeps a quantity of zero as a real zero', () => {
    expect(lineNutrients(line({ quantity: 0 })).calories).toBe(0);
  });
});

describe('buildPeriodStats', () => {
  const range = { from: '2026-09-20', to: '2026-09-22' };

  it('zero-fills every day and aggregates per day and per period', () => {
    const stats = buildPeriodStats(
      range,
      [
        line({ date: '2026-09-20', quantity: 100 }),
        line({ date: '2026-09-20', ingredientId: 'rice', nutrition: RICE, quantity: 100 }),
        line({ date: '2026-09-22', quantity: 200 }),
      ],
      [
        { date: '2026-09-20', mealType: 'LUNCH', count: 1 },
        { date: '2026-09-22', mealType: 'DINNER', count: 1 },
      ],
    );

    expect(stats.daily.map(day => day.date)).toEqual(['2026-09-20', '2026-09-21', '2026-09-22']);
    expect(stats.daily[0].nutrients.calories).toBe(295);
    expect(stats.daily[1].nutrients.calories).toBe(0);
    expect(stats.daily[1].meals).toBe(0);
    expect(stats.daily[2].nutrients.calories).toBe(330);
    expect(stats.totals.calories).toBe(625);
    expect(stats.totals.protein).toBeCloseTo(33.7 + 62, 1);
    expect(stats.totals.carbs).toBe(28);
    expect(stats.totals.fiber).toBeCloseTo(0.4);
    expect(stats.range.days).toBe(3);
  });

  it('averages over the calendar days of the period, not only days with meals', () => {
    const stats = buildPeriodStats(range, [line({ date: '2026-09-20', quantity: 200 })], []);
    expect(stats.totals.calories).toBe(330);
    expect(stats.dailyAverage.calories).toBe(110);
  });

  it('respects partial portions already applied to the quantity', () => {
    // 100 g of chicken in the recipe, half a portion eaten -> 50 g arrives from the query.
    const stats = buildPeriodStats(range, [line({ date: '2026-09-20', quantity: 50 })], []);
    expect(stats.totals.calories).toBe(82.5);
    expect(stats.totals.protein).toBe(15.5);
  });

  it('returns null totals — not zero — when no ingredient has the nutrient', () => {
    const stats = buildPeriodStats(range, [line({ date: '2026-09-20' })], []);
    expect(stats.totals.sugar).toBeNull();
    expect(stats.dailyAverage.sodium).toBeNull();
    expect(stats.totals.carbs).toBe(0);
  });

  it('handles an empty period', () => {
    const stats = buildPeriodStats(range, [], []);
    expect(stats.totals.calories).toBeNull();
    expect(stats.meals).toEqual({
      total: 0,
      perDay: 0,
      byType: { BREAKFAST: 0, LUNCH: 0, DINNER: 0 },
    });
    expect(stats.daily).toHaveLength(3);
  });

  it('counts meals by type and per day', () => {
    const stats = buildPeriodStats(
      range,
      [],
      [
        { date: '2026-09-20', mealType: 'BREAKFAST', count: 1 },
        { date: '2026-09-20', mealType: 'LUNCH', count: 1 },
        { date: '2026-09-21', mealType: 'LUNCH', count: 1 },
      ],
    );
    expect(stats.meals.total).toBe(3);
    expect(stats.meals.perDay).toBe(1);
    expect(stats.meals.byType).toEqual({ BREAKFAST: 1, LUNCH: 2, DINNER: 0 });
  });

  it('includes both boundary days and ignores rows outside the range', () => {
    const stats = buildPeriodStats(
      range,
      [
        line({ date: '2026-09-19' }),
        line({ date: '2026-09-20' }),
        line({ date: '2026-09-22' }),
        line({ date: '2026-09-23' }),
      ],
      [],
    );
    expect(stats.totals.calories).toBe(330);
  });

  it('skips lines that cannot be converted to grams', () => {
    const stats = buildPeriodStats(
      range,
      [line({ date: '2026-09-20', unit: 'PIECE', quantity: 3 })],
      [],
    );
    expect(stats.totals.calories).toBeNull();
  });
});

describe('buildIngredientUsage', () => {
  it('adds quantities within a unit family and switches to the larger unit', () => {
    const usage = buildIngredientUsage([
      line({ quantity: 500, uses: 1 }),
      line({ date: '2026-09-22', quantity: 300, uses: 1 }),
      line({ date: '2026-09-23', unit: 'KILOGRAM', quantity: 1, uses: 1 }),
    ]);
    expect(usage).toEqual([expect.objectContaining({ unit: 'KILOGRAM', quantity: 1.8, uses: 3 })]);
  });

  it('never adds grams to pieces — they stay separate rows', () => {
    const usage = buildIngredientUsage([
      line({ ingredientId: 'egg', name: 'Egg', quantity: 500, unit: 'GRAM' }),
      line({ ingredientId: 'egg', name: 'Egg', quantity: 2, unit: 'PIECE' }),
    ]);
    expect(usage).toHaveLength(2);
    expect(usage.map(row => [row.unit, row.quantity]).sort()).toEqual([
      ['GRAM', 500],
      ['UNIT', 2],
    ]);
  });

  it('treats UNIT and PIECE as one count and converts tablespoons to ml/L', () => {
    const usage = buildIngredientUsage([
      line({ ingredientId: 'egg', name: 'Egg', unit: 'UNIT', quantity: 2 }),
      line({ ingredientId: 'egg', name: 'Egg', unit: 'PIECE', quantity: 4, date: '2026-09-22' }),
      line({ ingredientId: 'oil', name: 'Oil', unit: 'TABLESPOON', quantity: 2 }),
    ]);
    expect(usage.find(r => r.ingredientId === 'egg')).toMatchObject({ unit: 'UNIT', quantity: 6 });
    expect(usage.find(r => r.ingredientId === 'oil')).toMatchObject({
      unit: 'MILLILITER',
      quantity: 30,
    });
  });

  it('orders by uses, and can be re-sorted by quantity within unit families', () => {
    const usage = buildIngredientUsage([
      line({ ingredientId: 'a', name: 'A', quantity: 100, uses: 5 }),
      line({ ingredientId: 'b', name: 'B', quantity: 900, uses: 2 }),
      line({ ingredientId: 'c', name: 'C', unit: 'PIECE', quantity: 50, uses: 9 }),
    ]);
    expect(usage.map(r => r.name)).toEqual(['C', 'A', 'B']);
    expect(sortIngredientUsage(usage, 'quantity').map(r => r.name)).toEqual(['B', 'A', 'C']);
    expect(sortIngredientUsage(usage, 'uses').map(r => r.name)).toEqual(['C', 'A', 'B']);
  });

  it('keeps an ingredient with no quantity in the list', () => {
    expect(buildIngredientUsage([line({ quantity: 0 })])).toEqual([
      expect.objectContaining({ quantity: 0, uses: 1 }),
    ]);
  });
});

describe('buildCategoryShares', () => {
  it('shares grams between categories and skips non-mass lines', () => {
    const shares = buildCategoryShares([
      line({ quantity: 300 }),
      line({ ingredientId: 'rice', category: 'GRAIN', quantity: 100 }),
      line({ ingredientId: 'egg', category: 'DAIRY', unit: 'PIECE', quantity: 4 }),
    ]);
    expect(shares).toEqual([
      { category: 'MEAT', grams: 300, uses: 1, sharePercent: 75 },
      { category: 'GRAIN', grams: 100, uses: 1, sharePercent: 25 },
    ]);
  });

  it('returns nothing without mass data', () => {
    expect(buildCategoryShares([])).toEqual([]);
  });
});

describe('findDataGaps', () => {
  it('flags ingredients without nutrition and ones in non-mass units', () => {
    const gaps = findDataGaps([
      line({
        ingredientId: 'mystery',
        name: 'Mystery',
        nutrition: NO_NUTRITION,
        ownedByUser: false,
      }),
      line({ ingredientId: 'oil', name: 'Oil', unit: 'TABLESPOON', quantity: 1 }),
      line(),
    ]);
    expect(gaps.missingNutrition).toEqual([
      { ingredientId: 'mystery', name: 'Mystery', icon: '🍗', editable: false },
    ]);
    expect(gaps.unconvertibleUnits.map(i => i.ingredientId)).toEqual(['oil']);
  });

  it('is empty when every ingredient is complete', () => {
    expect(findDataGaps([line()])).toEqual({ missingNutrition: [], unconvertibleUnits: [] });
  });
});

describe('presentation helpers', () => {
  it('computes percent change and refuses a missing or zero baseline', () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(10, 0)).toBeNull();
    expect(percentChange(10, null)).toBeNull();
    expect(percentChange(null, 10)).toBeNull();
  });

  it('formats nutrients with their unit, and unknown as a dash', () => {
    expect(formatNutrient('calories', 1234.56)).toBe('1,235 kcal');
    expect(formatNutrient('protein', 12.34)).toBe('12.3 g');
    expect(formatNutrient('fiber', null)).toBe('—');
  });

  it('picks tidy chart maxima and tick indices', () => {
    expect(niceCeil(0)).toBe(1);
    expect(niceCeil(83)).toBe(100);
    expect(niceCeil(1820)).toBe(2000);
    expect(niceCeil(2300)).toBe(2500);
    expect(evenTickIndices(3, 6)).toEqual([0, 1, 2]);
    expect(evenTickIndices(30, 4)).toEqual([0, 10, 19, 29]);
  });
});
