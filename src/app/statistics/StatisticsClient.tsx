'use client';

import { CategoryBreakdownCard } from '@/components/statistics/CategoryBreakdownCard';
import { DataGapsNote } from '@/components/statistics/DataGapsNote';
import { IngredientNutritionDialog } from '@/components/statistics/IngredientNutritionDialog';
import { MacroDistributionCard } from '@/components/statistics/MacroDistributionCard';
import { MealStatsCard } from '@/components/statistics/MealStatsCard';
import { NutrientExplorerCard } from '@/components/statistics/NutrientExplorerCard';
import { NutrientTrendCard } from '@/components/statistics/NutrientTrendCard';
import { PantryInsightsCard } from '@/components/statistics/PantryInsightsCard';
import { StatCard } from '@/components/statistics/StatCard';
import { StatisticsEmptyState } from '@/components/statistics/StatisticsEmptyState';
import { StatisticsErrorState } from '@/components/statistics/StatisticsErrorState';
import { StatisticsFilters } from '@/components/statistics/StatisticsFilters';
import { StatisticsSkeleton } from '@/components/statistics/StatisticsSkeleton';
import { TopIngredientsCard } from '@/components/statistics/TopIngredientsCard';
import { useStatisticsPage } from '@/hooks/statistics/useStatisticsPage';
import type { StatisticsFilterOptionsDTO } from '@/types/statistics';
import { formatNutrient, percentChange } from '@/utils/statistics';

interface StatisticsClientProps {
  filterOptions: StatisticsFilterOptionsDTO;
}

export function StatisticsClient({ filterOptions }: StatisticsClientProps) {
  const {
    filters,
    rangeError,
    hasActiveFilters,
    handlePresetChange,
    data,
    isLoading,
    isError,
    isRefreshing,
    retry,
    isEmpty,
    nutritionEditor,
    openNutritionEditor,
    closeNutritionEditor,
  } = useStatisticsPage();

  return (
    <main className="p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="mb-2 text-3xl">Statistics</h1>
        <p className="text-muted-foreground">
          What you&apos;ve actually eaten — built from the meals you cooked
        </p>
      </div>

      <div className="mb-6">
        <StatisticsFilters
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          options={filterOptions}
          rangeError={rangeError}
          onPresetChange={handlePresetChange}
        />
      </div>

      {isLoading ? <StatisticsSkeleton /> : null}
      {isError && !data ? <StatisticsErrorState onRetry={retry} /> : null}

      {data ? (
        <div
          aria-busy={isRefreshing}
          className={isRefreshing ? 'space-y-6 opacity-70 transition-opacity' : 'space-y-6'}
        >
          {isEmpty ? (
            <StatisticsEmptyState />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  deltaPercent={
                    data.previous
                      ? percentChange(data.current.totals.calories, data.previous.totals.calories)
                      : null
                  }
                  label="Total calories"
                  value={formatNutrient('calories', data.current.totals.calories)}
                />
                <StatCard
                  label="Average per day"
                  value={formatNutrient('calories', data.current.dailyAverage.calories)}
                />
                <StatCard
                  deltaPercent={
                    data.previous
                      ? percentChange(data.current.totals.protein, data.previous.totals.protein)
                      : null
                  }
                  hint={`${formatNutrient('protein', data.current.dailyAverage.protein)} per day`}
                  label="Total protein"
                  value={formatNutrient('protein', data.current.totals.protein)}
                />
                <StatCard
                  deltaPercent={
                    data.previous
                      ? percentChange(data.current.meals.total, data.previous.meals.total)
                      : null
                  }
                  hint={`${data.current.meals.perDay} per day`}
                  label="Meals cooked"
                  value={String(data.current.meals.total)}
                />
              </div>

              <DataGapsNote gaps={data.dataGaps} onEditNutrition={openNutritionEditor} />

              <NutrientTrendCard
                current={data.current}
                nutrient="calories"
                previous={data.previous}
              />

              <div className="grid gap-6 lg:grid-cols-2">
                <NutrientTrendCard
                  current={data.current}
                  nutrient="protein"
                  previous={data.previous}
                />
                <MacroDistributionCard current={data.current} />
              </div>

              <NutrientExplorerCard current={data.current} previous={data.previous} />

              <div className="grid gap-6 lg:grid-cols-2">
                <MealStatsCard meals={data.current.meals} />
                <CategoryBreakdownCard categories={data.categories} />
              </div>

              <TopIngredientsCard ingredients={data.ingredients} />
            </>
          )}

          <PantryInsightsCard pantry={data.pantry} />
        </div>
      ) : null}

      <IngredientNutritionDialog
        key={nutritionEditor?.ingredientId}
        target={nutritionEditor}
        onClose={closeNutritionEditor}
      />
    </main>
  );
}
