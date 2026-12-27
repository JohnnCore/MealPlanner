import { UNIT_DISPLAY } from '@/constants/unit';
import type { PantryItemDTO } from '@/types/pantry';
import type { PantryInsightsDTO } from '@/types/statistics';
import { freshnessLabel } from '@/utils/pantry';

interface PantryInsightsCardProps {
  pantry: PantryInsightsDTO;
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function ItemList({
  items,
  detail,
}: {
  items: PantryItemDTO[];
  detail: (item: PantryItemDTO) => string;
}) {
  return (
    <ul className="space-y-2">
      {items.map(item => (
        <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate">
            <span aria-hidden="true" className="mr-2">
              {item.icon}
            </span>
            {item.name}{' '}
            <span className="text-muted-foreground">
              {item.quantity} {UNIT_DISPLAY[item.unit]}
            </span>
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">{detail(item)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * A snapshot of the pantry as it is now — not tied to the selected period. Adding/wasting
 * history isn't recorded anywhere, so only what the pantry rows themselves know is shown.
 */
export function PantryInsightsCard({ pantry }: PantryInsightsCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-1 font-semibold">Pantry</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        {pantry.totalItems} {pantry.totalItems === 1 ? 'item' : 'items'} right now · not affected by
        the period
      </p>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-medium">Expiring soon</h3>
          {pantry.expiringSoon.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing expires in the next week.</p>
          ) : (
            <ItemList
              detail={item =>
                item.expiresAt
                  ? `${freshnessLabel(item.freshnessPercent)} · ${dateFormat.format(new Date(item.expiresAt))}`
                  : ''
              }
              items={pantry.expiringSoon}
            />
          )}
        </div>

        <div>
          <h3 className="mb-2 text-sm font-medium">Longest in the pantry</h3>
          {pantry.longestInPantry.length === 0 ? (
            <p className="text-sm text-muted-foreground">Your pantry is empty.</p>
          ) : (
            <ItemList
              detail={item => `since ${dateFormat.format(new Date(item.createdAt))}`}
              items={pantry.longestInPantry}
            />
          )}
        </div>
      </div>

      <p className="mt-5 text-xs text-muted-foreground">
        Ingredients added or thrown away over time aren&apos;t tracked yet, so those figures
        aren&apos;t shown.
      </p>
    </section>
  );
}
