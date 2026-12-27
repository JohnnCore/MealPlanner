import { Info } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { DataGapsDTO } from '@/types/statistics';

interface DataGapsNoteProps {
  gaps: DataGapsDTO;
  onEditNutrition: (target: { ingredientId: string; name: string }) => void;
}

/**
 * Discreet heads-up that some numbers are lower than reality. Never blocks the dashboard —
 * everything that *could* be computed is already on screen.
 */
export function DataGapsNote({ gaps, onEditNutrition }: DataGapsNoteProps) {
  const { missingNutrition, unconvertibleUnits } = gaps;
  if (missingNutrition.length === 0 && unconvertibleUnits.length === 0) return null;

  return (
    <aside className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm">
      <p className="mb-2 flex items-center gap-2 font-medium">
        <Info aria-hidden="true" className="size-4" />
        Some nutrition figures may be incomplete
      </p>

      {missingNutrition.length > 0 ? (
        <div className="mb-3">
          <p className="mb-1 text-muted-foreground">
            These ingredients have no nutrition values, so they add nothing to the totals:
          </p>
          <ul className="flex flex-wrap gap-2">
            {missingNutrition.map(ingredient => (
              <li
                key={ingredient.ingredientId}
                className="flex items-center gap-1 rounded-full border border-border bg-card py-0.5 pr-1 pl-3"
              >
                <span aria-hidden="true">{ingredient.icon}</span>
                {ingredient.name}
                {ingredient.editable ? (
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      onEditNutrition({
                        ingredientId: ingredient.ingredientId,
                        name: ingredient.name,
                      })
                    }
                  >
                    Add values
                  </Button>
                ) : (
                  <span className="pr-2 text-xs text-muted-foreground">shared ingredient</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {unconvertibleUnits.length > 0 ? (
        <p className="text-muted-foreground">
          Not counted because they&apos;re measured in ml, tbsp or pieces (no weight to convert
          from): {unconvertibleUnits.map(ingredient => ingredient.name).join(', ')}.
        </p>
      ) : null}
    </aside>
  );
}
