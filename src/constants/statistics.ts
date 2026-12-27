/**
 * Nutrients the dashboard can report. `key` matches the `Ingredient` column, and every
 * value is stored per 100 g of the ingredient (sodium in mg, calories in kcal, the rest
 * in g) — see the note on `Ingredient` in schema.prisma.
 */
export const NUTRIENTS = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fats', label: 'Fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sugar', label: 'Sugars', unit: 'g' },
  { key: 'saturatedFat', label: 'Saturated fat', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
] as const;

export type NutrientKey = (typeof NUTRIENTS)[number]['key'];

export const NUTRIENT_KEYS = NUTRIENTS.map(nutrient => nutrient.key);

export const NUTRIENT_BY_KEY = Object.fromEntries(
  NUTRIENTS.map(nutrient => [nutrient.key, nutrient]),
) as Record<NutrientKey, (typeof NUTRIENTS)[number]>;

/**
 * Series color per nutrient (theme tokens in globals.css). Nutrients without an own hue
 * share the muted foreground — they're only ever plotted one at a time, so the title
 * carries identity.
 */
export const NUTRIENT_COLOR: Record<NutrientKey, string> = {
  calories: 'var(--stat-calories)',
  protein: 'var(--stat-protein)',
  carbs: 'var(--stat-carbs)',
  fats: 'var(--stat-fats)',
  fiber: 'var(--muted-foreground)',
  sugar: 'var(--muted-foreground)',
  saturatedFat: 'var(--muted-foreground)',
  sodium: 'var(--muted-foreground)',
};

/** Macronutrients shown in the distribution bar, in display order. */
export const MACRO_KEYS = ['protein', 'carbs', 'fats'] as const satisfies readonly NutrientKey[];

/** Nutrients only shown once at least one ingredient in the period carries data for them. */
export const SECONDARY_NUTRIENT_KEYS = [
  'fiber',
  'sugar',
  'saturatedFat',
  'sodium',
] as const satisfies readonly NutrientKey[];

/**
 * Upper bound per 100 g for each nutrient — rejects typos (e.g. 5000 kcal) without being
 * so tight it rejects real foods (pure oil is ~900 kcal, table salt ~39 000 mg sodium).
 */
export const NUTRIENT_MAX_PER_100G: Record<NutrientKey, number> = {
  calories: 900,
  protein: 100,
  carbs: 100,
  fats: 100,
  fiber: 100,
  sugar: 100,
  saturatedFat: 100,
  sodium: 40000,
};

export const PERIOD_PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'last3Months', label: 'Last 3 months' },
  { value: 'thisYear', label: 'This year' },
  { value: 'custom', label: 'Custom' },
] as const;

export type PeriodPreset = (typeof PERIOD_PRESETS)[number]['value'];

export const DEFAULT_PERIOD_PRESET: PeriodPreset = 'last30';

export const LAST_3_MONTHS = 3;
export const LAST_7_DAYS = 7;
export const LAST_30_DAYS = 30;

/** Longest range the API accepts — keeps the daily series and the aggregate query bounded. */
export const MAX_RANGE_DAYS = 731;

export const EXPIRING_SOON_DAYS = 7;
export const PANTRY_HIGHLIGHT_LIMIT = 5;

/** Ingredients listed in the "most consumed" table before the "show all" toggle. */
export const TOP_INGREDIENTS_PREVIEW = 8;

export const INGREDIENT_SORT_OPTIONS = [
  { value: 'quantity', label: 'Quantity' },
  { value: 'uses', label: 'Uses' },
] as const;

export type IngredientSort = (typeof INGREDIENT_SORT_OPTIONS)[number]['value'];

/** Sentinel for "no filter" in the Select components (Radix Select can't hold an empty value). */
export const ALL_FILTER_VALUE = 'all';
