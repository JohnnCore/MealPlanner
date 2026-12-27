import { INGREDIENT_CATEGORY_LABELS } from '@/constants/ingredients';
import type { CategoryShareDTO } from '@/types/statistics';

interface CategoryBreakdownCardProps {
  categories: CategoryShareDTO[];
}

function formatGrams(grams: number): string {
  return grams >= 1000
    ? `${(grams / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} kg`
    : `${Math.round(grams)} g`;
}

export function CategoryBreakdownCard({ categories }: CategoryBreakdownCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-1 font-semibold">Food categories</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Share by weight — only ingredients measured in g or kg are compared
      </p>

      {categories.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Not enough data.</p>
      ) : (
        <ul className="space-y-3">
          {categories.map(({ category, grams, sharePercent }) => (
            <li key={category}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span>{INGREDIENT_CATEGORY_LABELS[category]}</span>
                <span className="text-muted-foreground">
                  {formatGrams(grams)} ·{' '}
                  <span className="font-medium text-foreground">{Math.round(sharePercent)}%</span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-stat-protein"
                  style={{ width: `${sharePercent}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
