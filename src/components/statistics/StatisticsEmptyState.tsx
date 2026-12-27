import Link from 'next/link';

import { Button } from '@/components/ui/button';

export function StatisticsEmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
      <div aria-hidden="true" className="mb-3 text-4xl">
        📊
      </div>
      <p className="mb-1 font-semibold">No consumption data for this period yet.</p>
      <p className="mx-auto mb-5 max-w-md text-sm text-muted-foreground">
        Statistics are built from meals you mark as cooked. Plan a recipe in the Meal Planner, open
        it and press Cook — it will show up here.
      </p>
      <Button asChild>
        <Link href="/planner">Go to the Meal Planner</Link>
      </Button>
    </div>
  );
}
