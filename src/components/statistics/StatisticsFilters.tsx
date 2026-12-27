'use client';

import type { IngredientCategory, MealType } from '@prisma/client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { INGREDIENT_CATEGORIES, INGREDIENT_CATEGORY_LABELS } from '@/constants/ingredients';
import { MEAL_TYPE_LABELS, MEAL_TYPES } from '@/constants/mealPlan';
import type { PeriodPreset } from '@/constants/statistics';
import { ALL_FILTER_VALUE, PERIOD_PRESETS } from '@/constants/statistics';
import { fromSelectValue } from '@/hooks/statistics/useStatisticsPage';
import type { StatisticsFilterState } from '@/types/state/statistics';
import type { StatisticsFilterOptionsDTO } from '@/types/statistics';

interface StatisticsFiltersProps {
  filters: StatisticsFilterState;
  options: StatisticsFilterOptionsDTO;
  hasActiveFilters: boolean;
  rangeError: string | null;
  onPresetChange: (preset: PeriodPreset) => void;
}

function FilterSelect({
  label,
  value,
  allLabel,
  onChange,
  children,
}: {
  label: string;
  value: string | undefined;
  allLabel: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <Label className="mb-1.5 block text-xs text-muted-foreground">{label}</Label>
      <Select value={value ?? ALL_FILTER_VALUE} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_FILTER_VALUE}>{allLabel}</SelectItem>
          {children}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Global filters: every chart and table on the page follows them. */
export function StatisticsFilters({
  filters,
  options,
  hasActiveFilters,
  rangeError,
  onPresetChange,
}: StatisticsFiltersProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <Label className="mb-1.5 block text-xs text-muted-foreground">Period</Label>
          <Select value={filters.preset} onValueChange={v => onPresetChange(v as PeriodPreset)}>
            <SelectTrigger aria-label="Period" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_PRESETS.map(preset => (
                <SelectItem key={preset.value} value={preset.value}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <FilterSelect
          allLabel="All meals"
          label="Meal type"
          value={filters.mealType}
          onChange={v => filters.setMealType(fromSelectValue<MealType>(v))}
        >
          {MEAL_TYPES.map(type => (
            <SelectItem key={type} value={type}>
              {MEAL_TYPE_LABELS[type]}
            </SelectItem>
          ))}
        </FilterSelect>

        <FilterSelect
          allLabel="All categories"
          label="Food category"
          value={filters.category}
          onChange={v => filters.setCategory(fromSelectValue<IngredientCategory>(v))}
        >
          {INGREDIENT_CATEGORIES.map(category => (
            <SelectItem key={category} value={category}>
              {INGREDIENT_CATEGORY_LABELS[category]}
            </SelectItem>
          ))}
        </FilterSelect>

        <FilterSelect
          allLabel="All ingredients"
          label="Ingredient"
          value={filters.ingredientId}
          onChange={v => filters.setIngredientId(fromSelectValue<string>(v))}
        >
          {options.ingredients.map(ingredient => (
            <SelectItem key={ingredient.id} value={ingredient.id}>
              {ingredient.icon} {ingredient.name}
            </SelectItem>
          ))}
        </FilterSelect>

        <FilterSelect
          allLabel="All recipes"
          label="Recipe"
          value={filters.recipeId}
          onChange={v => filters.setRecipeId(fromSelectValue<string>(v))}
        >
          {options.recipes.map(recipe => (
            <SelectItem key={recipe.id} value={recipe.id}>
              {recipe.title}
            </SelectItem>
          ))}
        </FilterSelect>

        {filters.preset === 'custom' ? (
          <>
            <div className="min-w-0">
              <Label className="mb-1.5 block text-xs text-muted-foreground" htmlFor="stats-from">
                From
              </Label>
              <Input
                id="stats-from"
                max={filters.customTo || undefined}
                type="date"
                value={filters.customFrom}
                onChange={e => filters.setCustomRange(e.target.value, filters.customTo)}
              />
            </div>
            <div className="min-w-0">
              <Label className="mb-1.5 block text-xs text-muted-foreground" htmlFor="stats-to">
                To
              </Label>
              <Input
                id="stats-to"
                min={filters.customFrom || undefined}
                type="date"
                value={filters.customTo}
                onChange={e => filters.setCustomRange(filters.customFrom, e.target.value)}
              />
            </div>
          </>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Switch
            checked={filters.compare}
            id="stats-compare"
            onCheckedChange={filters.setCompare}
          />
          <Label htmlFor="stats-compare">Compare with previous period</Label>
        </div>

        {hasActiveFilters || filters.preset !== 'last30' || filters.compare ? (
          <Button size="sm" variant="ghost" onClick={filters.reset}>
            Reset filters
          </Button>
        ) : null}
      </div>

      {rangeError ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {rangeError}
        </p>
      ) : null}
    </div>
  );
}
