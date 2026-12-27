/**
 * Reference nutrition per 100 g for the shared ingredient catalogue, rounded from
 * USDA FoodData Central-style averages. These are typical values, not lab figures — good
 * enough for a consumption overview, and editable per ingredient in the app.
 *
 * Convention: meat, fish, vegetables, fruit, grains and pasta are raw / dry as bought,
 * legumes are cooked / canned (that's how recipes weigh them). `null` means "unknown" —
 * a value we're not confident about is left out rather than guessed.
 *
 * Keys are lower-case ingredient names; near-duplicates the AI recipe generator creates
 * ("carrots", "garlic cloves", …) are listed as aliases so they get the same values.
 * Self-contained on purpose: the seed runs outside the Next.js app (see seed.mts).
 */

export interface NutritionPer100g {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fats: number | null;
  fiber: number | null;
  sugar: number | null;
  saturatedFat: number | null;
  /** mg */
  sodium: number | null;
}

/** kcal, protein, carbs, fat, fiber, sugars, saturated fat (g), sodium (mg). */
const n = (
  calories: number | null,
  protein: number | null,
  carbs: number | null,
  fats: number | null,
  fiber: number | null,
  sugar: number | null,
  saturatedFat: number | null,
  sodium: number | null,
): NutritionPer100g => ({ calories, protein, carbs, fats, fiber, sugar, saturatedFat, sodium });

const TOMATO = n(18, 0.9, 3.9, 0.2, 1.2, 2.6, 0.03, 5);
const ONION = n(40, 1.1, 9.3, 0.1, 1.7, 4.2, 0.04, 4);
const POTATO = n(77, 2, 17.5, 0.1, 2.2, 0.8, 0.03, 6);
const GARLIC = n(149, 6.4, 33.1, 0.5, 2.1, 1, 0.09, 17);
const CELERY = n(16, 0.7, 3, 0.2, 1.6, 1.3, 0.04, 80);
const CARROT = n(41, 0.9, 9.6, 0.2, 2.8, 4.7, 0.04, 69);
const CHEDDAR = n(403, 24.9, 1.3, 33.1, 0, 0.5, 21.1, 653);
const FLOUR = n(364, 10.3, 76.3, 1, 2.7, 0.3, 0.15, 2);
const PASTA = n(371, 13, 74.7, 1.5, 3.2, 2.7, 0.3, 6);
const CHICKEN_BREAST = n(120, 22.5, 0, 2.6, 0, 0, 0.6, 45);
const BUTTER = n(717, 0.9, 0.1, 81, 0, 0.1, 51.4, 11);
const OLIVE_OIL = n(884, 0, 0, 100, 0, 0, 13.8, 2);
const BLACK_PEPPER = n(251, 10.4, 63.9, 3.3, 25.3, 0.6, 1.4, 20);
const SALT = n(0, 0, 0, 0, 0, 0, 0, 38758);
const EGG = n(143, 12.6, 0.7, 9.5, 0, 0.4, 3.1, 142);

export const NUTRITION_PER_100G: Record<string, NutritionPer100g> = {
  // Vegetables
  tomato: TOMATO,
  'cherry tomatoes': TOMATO,
  'plum tomatoes': TOMATO,
  'diced tomatoes': n(32, 1.6, 7.3, 0.3, 1.9, 4, 0.04, 132),
  onion: ONION,
  'yellow onion': ONION,
  carrot: CARROT,
  carrots: CARROT,
  potato: POTATO,
  'russet potatoes': POTATO,
  spinach: n(23, 2.9, 3.6, 0.4, 2.2, 0.4, 0.06, 79),
  'bell pepper': n(20, 0.9, 4.6, 0.2, 1.7, 2.4, 0.03, 3),
  'red bell pepper': n(31, 1, 6, 0.3, 2.1, 4.2, 0.03, 4),
  broccoli: n(34, 2.8, 6.6, 0.4, 2.6, 1.7, 0.04, 33),
  garlic: GARLIC,
  'garlic clove': GARLIC,
  'garlic cloves': GARLIC,
  ginger: n(80, 1.8, 17.8, 0.8, 2, 1.7, 0.2, 13),
  'celery stalk': CELERY,
  'celery stalks': CELERY,
  zucchini: n(17, 1.2, 3.1, 0.3, 1, 2.5, 0.08, 8),
  'fresh basil': n(23, 3.2, 2.7, 0.6, 1.6, 0.3, 0.04, 4),

  // Fruit
  apple: n(52, 0.3, 13.8, 0.2, 2.4, 10.4, 0.03, 1),
  banana: n(89, 1.1, 22.8, 0.3, 2.6, 12.2, 0.11, 1),
  lemon: n(29, 1.1, 9.3, 0.3, 2.8, 2.5, 0.04, 2),
  avocado: n(160, 2, 8.5, 14.7, 6.7, 0.7, 2.1, 7),
  'lime juice': n(25, 0.4, 8.4, 0.1, 0.4, 1.7, 0.01, 2),

  // Meat & fish
  'chicken breast': CHICKEN_BREAST,
  'ground beef': n(254, 17.2, 0, 20, 0, 0, 7.7, 66),
  'beef chuck roast': n(220, 18.5, 0, 16, 0, 0, 6.5, 65),
  bacon: n(417, 12.6, 1.4, 40, 0, 0, 14, null),
  salmon: n(208, 20.4, 0, 13.4, 0, 0, 3.1, 59),
  shrimp: n(85, 20.1, 0, 0.5, 0, 0, 0.1, null),

  // Dairy & eggs
  milk: n(61, 3.2, 4.8, 3.3, 0, 5.1, 1.9, 43),
  cheese: CHEDDAR,
  'cheddar cheese': CHEDDAR,
  'parmesan cheese': n(431, 38, 4.1, 29, 0, 0.9, 19, 1529),
  butter: BUTTER,
  eggs: EGG,
  yogurt: n(61, 3.5, 4.7, 3.3, 0, 4.7, 2.1, 46),
  'heavy cream': n(340, 2.8, 2.8, 36, 0, 2.9, 23, 27),
  'firm tofu': n(144, 17.3, 2.8, 8.7, 2.3, 0.6, 1.3, 14),

  // Grains
  rice: n(365, 7.1, 80, 0.7, 1.3, 0.1, 0.2, 5),
  pasta: PASTA,
  spaghetti: PASTA,
  'penne pasta': PASTA,
  bread: n(265, 9, 49, 3.2, 2.7, 5, 0.7, 491),
  flour: FLOUR,
  'all-purpose flour': FLOUR,

  // Legumes (cooked / canned)
  'black beans': n(132, 8.9, 23.7, 0.5, 8.7, 0.3, 0.1, 1),
  chickpeas: n(164, 8.9, 27.4, 2.6, 7.6, 4.8, 0.3, 7),
  'brown lentils': n(116, 9, 20.1, 0.4, 7.9, 1.8, 0.05, 2),
  'cannellini beans': n(139, 9.7, 25.1, 0.4, 6.3, null, 0.1, null),

  // Spices, oils, pantry
  salt: SALT,
  'black pepper': BLACK_PEPPER,
  'dried oregano': n(265, 9, 68.9, 4.3, 42.5, 4.1, 1.6, 25),
  'dried thyme': n(276, 9.1, 63.9, 7.4, 37, null, 2.7, 55),
  'ground cumin': n(375, 17.8, 44.2, 22.3, 10.5, 2.3, 1.5, 168),
  'olive oil': OLIVE_OIL,
  'sesame oil': n(884, 0, 0, 100, 0, 0, 14.2, 0),
  'almond butter': n(614, 21, 19, 56, 10.3, 4.4, 4.2, 7),
  'soy sauce': n(53, 8.1, 4.9, 0.6, 0.8, 0.4, 0.1, 5493),
  'maple syrup': n(260, 0, 67, 0.1, 0, 60.5, 0, 12),
  'beef broth': n(7, 1.1, 0.2, 0.2, 0, 0, 0.1, null),
  'vegetable broth': n(6, 0.3, 1.1, 0.1, 0, null, 0, null),
};

export function nutritionFor(name: string): NutritionPer100g | undefined {
  return NUTRITION_PER_100G[name.trim().toLowerCase()];
}
