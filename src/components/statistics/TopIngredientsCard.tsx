'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { INGREDIENT_CATEGORY_LABELS } from '@/constants/ingredients';
import type { IngredientSort } from '@/constants/statistics';
import { INGREDIENT_SORT_OPTIONS, TOP_INGREDIENTS_PREVIEW } from '@/constants/statistics';
import { UNIT_DISPLAY } from '@/constants/unit';
import type { IngredientUsageDTO } from '@/types/statistics';
import { sortIngredientUsage } from '@/utils/statistics';

interface TopIngredientsCardProps {
  ingredients: IngredientUsageDTO[];
}

export function TopIngredientsCard({ ingredients }: TopIngredientsCardProps) {
  const [sortBy, setSortBy] = useState<IngredientSort>('uses');
  const [showAll, setShowAll] = useState(false);

  const sorted = sortIngredientUsage(ingredients, sortBy);
  const visible = showAll ? sorted : sorted.slice(0, TOP_INGREDIENTS_PREVIEW);

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Most consumed ingredients</h2>
        <div aria-label="Sort ingredients by" className="flex gap-1" role="group">
          {INGREDIENT_SORT_OPTIONS.map(option => (
            <Button
              key={option.value}
              aria-pressed={sortBy === option.value}
              size="sm"
              variant={sortBy === option.value ? 'default' : 'outline'}
              onClick={() => setSortBy(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No ingredients in this period.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-3 font-normal" scope="col">
                  Ingredient
                </th>
                <th className="py-2 pr-3 text-right font-normal" scope="col">
                  Quantity
                </th>
                <th className="py-2 text-right font-normal" scope="col">
                  Uses
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map(row => (
                <tr
                  key={`${row.ingredientId}-${row.unit}`}
                  className="border-b border-border/60 last:border-0"
                >
                  <td className="py-2 pr-3">
                    <span aria-hidden="true" className="mr-2">
                      {row.icon}
                    </span>
                    {row.name}
                    <span className="ml-2 text-xs text-muted-foreground">
                      {INGREDIENT_CATEGORY_LABELS[row.category]}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {row.quantity.toLocaleString('en-US', { maximumFractionDigits: 2 })}{' '}
                    {UNIT_DISPLAY[row.unit]}
                  </td>
                  <td className="py-2 text-right tabular-nums">{row.uses}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sorted.length > TOP_INGREDIENTS_PREVIEW ? (
        <Button className="mt-3" size="sm" variant="ghost" onClick={() => setShowAll(v => !v)}>
          {showAll ? 'Show less' : `Show all ${sorted.length}`}
        </Button>
      ) : null}
    </section>
  );
}
