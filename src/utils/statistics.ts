import type { IngredientCategory, MealType, UnitType } from '@prisma/client';

import { MEAL_TYPES } from '@/constants/mealPlan';
import type { IngredientSort, NutrientKey, PeriodPreset } from '@/constants/statistics';
import {
  LAST_3_MONTHS,
  LAST_7_DAYS,
  LAST_30_DAYS,
  NUTRIENT_BY_KEY,
  NUTRIENT_KEYS,
} from '@/constants/statistics';
import type { UnitFamily } from '@/constants/unit';
import { UNIT_FAMILY, UNIT_TO_BASE_FACTOR } from '@/constants/unit';
import type {
  CategoryShareDTO,
  ConsumptionLine,
  DailyStatsDTO,
  DataGapsDTO,
  DateRangeDTO,
  IngredientUsageDTO,
  MealCountRow,
  MealStatsDTO,
  NutrientTotals,
  PeriodStatsDTO,
} from '@/types/statistics';
import { convertUnit } from '@/utils/unit';

/* -------------------------------------------------------------------------- */
/* Dates — every day is a `YYYY-MM-DD` key, arithmetic is done in UTC so DST  */
/* and the server's/browser's time zone can never move a meal to another day. */
/* -------------------------------------------------------------------------- */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const keyToUtcMs = (key: string) => Date.parse(`${key}T00:00:00.000Z`);
const utcMsToKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function addDaysToKey(key: string, days: number): string {
  return utcMsToKey(keyToUtcMs(key) + days * MS_PER_DAY);
}

/** Number of calendar days from `from` to `to`, both included. */
export function daysInRange(from: string, to: string): number {
  return Math.round((keyToUtcMs(to) - keyToUtcMs(from)) / MS_PER_DAY) + 1;
}

export function enumerateDateKeys(from: string, to: string): string[] {
  return Array.from({ length: daysInRange(from, to) }, (_, i) => addDaysToKey(from, i));
}

export function toDateRange(from: string, to: string): DateRangeDTO {
  return { from, to, days: daysInRange(from, to) };
}

/** Same day-of-month `months` earlier, clamped to the month's last day (31 Dec -> 30 Sep). */
function subtractMonths(key: string, months: number): string {
  const [year, month, day] = key.split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 - months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return utcMsToKey(target.getTime());
}

/**
 * Resolves a preset to a concrete range ending on `todayKey` (the *user's* today, computed
 * in the browser). Returns `null` for a custom preset without a valid range.
 */
export function resolvePeriod(
  preset: PeriodPreset,
  todayKey: string,
  custom?: { from: string; to: string },
): { from: string; to: string } | null {
  switch (preset) {
    case 'today':
      return { from: todayKey, to: todayKey };
    case 'last7':
      return { from: addDaysToKey(todayKey, -(LAST_7_DAYS - 1)), to: todayKey };
    case 'last30':
      return { from: addDaysToKey(todayKey, -(LAST_30_DAYS - 1)), to: todayKey };
    case 'last3Months':
      return { from: addDaysToKey(subtractMonths(todayKey, LAST_3_MONTHS), 1), to: todayKey };
    case 'thisYear':
      return { from: `${todayKey.slice(0, 4)}-01-01`, to: todayKey };
    case 'custom':
      return custom && custom.from && custom.to && custom.from <= custom.to ? custom : null;
  }
}

/** The range of equal length that ends the day before `range` starts. */
export function previousPeriod(range: { from: string; to: string }): {
  from: string;
  to: string;
} {
  const days = daysInRange(range.from, range.to);
  return { from: addDaysToKey(range.from, -days), to: addDaysToKey(range.from, -1) };
}

/* -------------------------------------------------------------------------- */
/* Nutrition                                                                  */
/* -------------------------------------------------------------------------- */

/** Grams for a mass-unit quantity; `null` for volume/count, which need density or piece weight. */
export function toGrams(quantity: number, unit: UnitType): number | null {
  return convertUnit(quantity, unit, 'GRAM');
}

type NutrientAccumulator = Record<NutrientKey, { sum: number; hasData: boolean }>;

const emptyAccumulator = (): NutrientAccumulator =>
  Object.fromEntries(
    NUTRIENT_KEYS.map(key => [key, { sum: 0, hasData: false }]),
  ) as NutrientAccumulator;

const zeroNutrients = (): Record<NutrientKey, number> =>
  Object.fromEntries(NUTRIENT_KEYS.map(key => [key, 0])) as Record<NutrientKey, number>;

/**
 * Nutrients contributed by one consumed line, or `null` per nutrient when the line can't
 * contribute (not measured in mass, or the ingredient has no value for it) — never 0.
 */
export function lineNutrients(line: ConsumptionLine): Record<NutrientKey, number | null> {
  const grams = toGrams(line.quantity, line.unit);
  return Object.fromEntries(
    NUTRIENT_KEYS.map(key => {
      const per100g = line.nutrition[key];
      return [key, grams === null || per100g === null ? null : (grams * per100g) / 100];
    }),
  ) as Record<NutrientKey, number | null>;
}

/** Keeps float noise (0.1 + 0.2) out of the API output without hiding real precision. */
const round = (value: number) => Math.round(value * 100) / 100;

const finalizeTotals = (acc: NutrientAccumulator): NutrientTotals =>
  Object.fromEntries(
    NUTRIENT_KEYS.map(key => [key, acc[key].hasData ? round(acc[key].sum) : null]),
  ) as NutrientTotals;

function buildMealStats(rows: MealCountRow[], days: number): MealStatsDTO {
  const byType = Object.fromEntries(MEAL_TYPES.map(type => [type, 0])) as Record<MealType, number>;
  let total = 0;
  for (const row of rows) {
    byType[row.mealType] += row.count;
    total += row.count;
  }
  return { total, perDay: days > 0 ? round(total / days) : 0, byType };
}

/**
 * Turns the aggregated consumption rows of one period into daily series, totals, daily
 * averages and meal counts. Every calendar day of the range is present (zero-filled) so
 * charts and the previous-period overlay line up index by index. Averages divide by the
 * calendar days in the range, not only the days with meals.
 */
export function buildPeriodStats(
  range: { from: string; to: string },
  lines: ConsumptionLine[],
  mealRows: MealCountRow[],
): PeriodStatsDTO {
  const dateRange = toDateRange(range.from, range.to);
  const daily = new Map<string, DailyStatsDTO>(
    enumerateDateKeys(range.from, range.to).map(date => [
      date,
      { date, meals: 0, nutrients: zeroNutrients() },
    ]),
  );
  const totals = emptyAccumulator();

  for (const line of lines) {
    const day = daily.get(line.date);
    if (!day) continue;
    const nutrients = lineNutrients(line);
    for (const key of NUTRIENT_KEYS) {
      const value = nutrients[key];
      if (value === null) continue;
      day.nutrients[key] += value;
      totals[key].sum += value;
      totals[key].hasData = true;
    }
  }

  for (const row of mealRows) {
    const day = daily.get(row.date);
    if (day) day.meals += row.count;
  }

  const totalsDto = finalizeTotals(totals);
  const dailyAverage = Object.fromEntries(
    NUTRIENT_KEYS.map(key => {
      const total = totalsDto[key];
      return [key, total === null ? null : round(total / dateRange.days)];
    }),
  ) as NutrientTotals;

  return {
    range: dateRange,
    daily: [...daily.values()].map(day => ({
      ...day,
      nutrients: Object.fromEntries(
        NUTRIENT_KEYS.map(key => [key, round(day.nutrients[key])]),
      ) as Record<NutrientKey, number>,
    })),
    totals: totalsDto,
    dailyAverage,
    meals: buildMealStats(mealRows, dateRange.days),
  };
}

/* -------------------------------------------------------------------------- */
/* Ingredients, categories, data gaps                                         */
/* -------------------------------------------------------------------------- */

/** Unit a family's base quantity is shown in, switching to the larger unit past 1000. */
function displayUnit(family: UnitFamily, baseQuantity: number): { unit: UnitType; factor: number } {
  const large = baseQuantity >= 1000;
  if (family === 'MASS') {
    return large ? { unit: 'KILOGRAM', factor: 1000 } : { unit: 'GRAM', factor: 1 };
  }
  if (family === 'VOLUME') {
    return large ? { unit: 'LITER', factor: 1000 } : { unit: 'MILLILITER', factor: 1 };
  }
  return { unit: 'UNIT', factor: 1 };
}

/**
 * Total consumption per ingredient *and unit family*: 500 g + 1 kg become 1.5 kg, but
 * 500 g + 2 pieces stay two separate rows. Sorted by number of uses, then name.
 */
export function buildIngredientUsage(lines: ConsumptionLine[]): IngredientUsageDTO[] {
  const groups = new Map<
    string,
    { line: ConsumptionLine; family: UnitFamily; base: number; uses: number }
  >();

  for (const line of lines) {
    const family = UNIT_FAMILY[line.unit];
    const key = `${line.ingredientId}|${family}`;
    const base = line.quantity * UNIT_TO_BASE_FACTOR[line.unit];
    const group = groups.get(key);
    if (group) {
      group.base += base;
      group.uses += line.uses;
    } else {
      groups.set(key, { line, family, base, uses: line.uses });
    }
  }

  return [...groups.values()]
    .map(({ line, family, base, uses }) => {
      const { unit, factor } = displayUnit(family, base);
      return {
        ingredientId: line.ingredientId,
        name: line.name,
        icon: line.icon,
        category: line.category,
        quantity: round(base / factor),
        unit,
        uses,
      };
    })
    .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name));
}

/**
 * Re-sorts usage rows. Quantities of different unit families aren't comparable, so
 * "by quantity" orders by family (mass, volume, count) and then by the amount in base units.
 */
export function sortIngredientUsage(
  usage: IngredientUsageDTO[],
  sortBy: IngredientSort,
): IngredientUsageDTO[] {
  if (sortBy === 'uses') {
    return [...usage].sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name));
  }

  const familyOrder: UnitFamily[] = ['MASS', 'VOLUME', 'COUNT'];
  const base = (row: IngredientUsageDTO) => row.quantity * UNIT_TO_BASE_FACTOR[row.unit];
  return [...usage].sort(
    (a, b) =>
      familyOrder.indexOf(UNIT_FAMILY[a.unit]) - familyOrder.indexOf(UNIT_FAMILY[b.unit]) ||
      base(b) - base(a) ||
      a.name.localeCompare(b.name),
  );
}

/** Grams per category, over the lines measured in mass — the only ones comparable with each other. */
export function buildCategoryShares(lines: ConsumptionLine[]): CategoryShareDTO[] {
  const groups = new Map<IngredientCategory, { grams: number; uses: number }>();
  let totalGrams = 0;

  for (const line of lines) {
    const grams = toGrams(line.quantity, line.unit);
    if (grams === null) continue;
    const group = groups.get(line.category) ?? { grams: 0, uses: 0 };
    group.grams += grams;
    group.uses += line.uses;
    groups.set(line.category, group);
    totalGrams += grams;
  }

  return [...groups.entries()]
    .map(([category, { grams, uses }]) => ({
      category,
      grams: round(grams),
      uses,
      sharePercent: totalGrams > 0 ? round((grams / totalGrams) * 100) : 0,
    }))
    .sort((a, b) => b.grams - a.grams);
}

/** The core numbers a food label always has — an ingredient missing all of them is "no nutrition data". */
const CORE_NUTRIENTS: NutrientKey[] = ['calories', 'protein', 'carbs', 'fats'];

/** Which consumed ingredients leave holes in the nutrition numbers, and why. */
export function findDataGaps(lines: ConsumptionLine[]): DataGapsDTO {
  const missingNutrition = new Map<string, DataGapsDTO['missingNutrition'][number]>();
  const unconvertible = new Map<string, DataGapsDTO['unconvertibleUnits'][number]>();

  for (const line of lines) {
    const ref = { ingredientId: line.ingredientId, name: line.name, icon: line.icon };
    if (toGrams(line.quantity, line.unit) === null) {
      unconvertible.set(line.ingredientId, ref);
    } else if (CORE_NUTRIENTS.every(key => line.nutrition[key] === null)) {
      missingNutrition.set(line.ingredientId, { ...ref, editable: line.ownedByUser });
    }
  }

  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  return {
    missingNutrition: [...missingNutrition.values()].sort(byName),
    unconvertibleUnits: [...unconvertible.values()].sort(byName),
  };
}

/* -------------------------------------------------------------------------- */
/* Presentation helpers                                                       */
/* -------------------------------------------------------------------------- */

/** Percentage change from `previous` to `current`; `null` when there's no baseline to compare with. */
export function percentChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return round(((current - previous) / previous) * 100);
}

export function formatNutrient(key: NutrientKey, value: number | null): string {
  if (value === null) return '—';
  const { unit } = NUTRIENT_BY_KEY[key];
  const digits = key === 'calories' || key === 'sodium' || Math.abs(value) >= 100 ? 0 : 1;
  return `${value.toLocaleString('en-US', { maximumFractionDigits: digits })} ${unit}`;
}

/** "Sep 12" for a `YYYY-MM-DD` key, or "Mon 12" when `weekday` is set (short ranges). */
export function formatDateLabel(key: string, weekday = false): string {
  return new Date(`${key}T00:00:00.000Z`).toLocaleDateString(
    'en-US',
    weekday
      ? { weekday: 'short', day: 'numeric', timeZone: 'UTC' }
      : { month: 'short', day: 'numeric', timeZone: 'UTC' },
  );
}

/** Rounds a chart's maximum up to a 1/2/2.5/5 × 10ⁿ step so gridlines land on tidy numbers. */
export function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find(s => value <= s * magnitude) ?? 10;
  return step * magnitude;
}

/** Up to `count` indices spread evenly over `length` items, always including first and last. */
export function evenTickIndices(length: number, count: number): number[] {
  if (length <= count) return Array.from({ length }, (_, i) => i);
  return Array.from({ length: count }, (_, i) => Math.round((i * (length - 1)) / (count - 1)));
}
