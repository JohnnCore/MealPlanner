import { MEAL_TYPE_LABELS, MEAL_TYPES } from '@/constants/mealPlan';
import type { MealStatsDTO } from '@/types/statistics';

interface MealStatsCardProps {
  meals: MealStatsDTO;
}

export function MealStatsCard({ meals }: MealStatsCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-1 font-semibold">Meals</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        {meals.total} cooked · {meals.perDay.toLocaleString('en-US')} per day on average
      </p>

      <ul className="space-y-3">
        {MEAL_TYPES.map(type => {
          const count = meals.byType[type];
          const percent = meals.total > 0 ? (count / meals.total) * 100 : 0;
          return (
            <li key={type}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span>{MEAL_TYPE_LABELS[type]}</span>
                <span className="font-medium">{count}</span>
              </div>
              <div className="h-2 rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-stat-calories"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
