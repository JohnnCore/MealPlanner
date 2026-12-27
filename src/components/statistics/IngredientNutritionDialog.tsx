'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { NutrientKey } from '@/constants/statistics';
import { NUTRIENT_KEYS, NUTRIENTS } from '@/constants/statistics';
import { useUpdateIngredientNutrition } from '@/hooks/statistics/useStatistics';
import type { IngredientNutritionInput } from '@/lib/schemas/ingredients';

interface IngredientNutritionDialogProps {
  target: { ingredientId: string; name: string } | null;
  onClose: () => void;
}

type FormValues = Record<NutrientKey, string>;

const EMPTY_FORM = Object.fromEntries(NUTRIENT_KEYS.map(key => [key, ''])) as FormValues;

/** Blank means "unknown" (stored as null); `0` is a real zero. */
function toInput(values: FormValues): IngredientNutritionInput {
  return Object.fromEntries(
    NUTRIENT_KEYS.map(key => [key, values[key].trim() === '' ? null : Number(values[key])]),
  ) as IngredientNutritionInput;
}

/**
 * Sets an ingredient's nutrition per 100 g. The parent remounts it (via `key`) for each
 * ingredient, so the form always starts empty rather than syncing state in an effect.
 */
export function IngredientNutritionDialog({ target, onClose }: IngredientNutritionDialogProps) {
  const update = useUpdateIngredientNutrition();
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);

  const hasAnyValue = NUTRIENT_KEYS.some(key => values[key].trim() !== '');
  const hasInvalid = NUTRIENT_KEYS.some(
    key => values[key].trim() !== '' && !(Number(values[key]) >= 0),
  );

  const handleSave = () => {
    if (!target || !hasAnyValue || hasInvalid) return;
    update.mutate(
      { ingredientId: target.ingredientId, ...toInput(values) },
      { onSuccess: onClose },
    );
  };

  return (
    <Dialog open={target !== null} onOpenChange={open => (open ? undefined : onClose())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nutrition — {target?.name}</DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          Values per 100 g. Leave a field empty if you don&apos;t know it.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {NUTRIENTS.map(({ key, label, unit }) => (
            <div key={key}>
              <Label className="mb-1 block text-sm" htmlFor={`nutrition-${key}`}>
                {label} ({unit})
              </Label>
              <Input
                id={`nutrition-${key}`}
                inputMode="decimal"
                min={0}
                step="any"
                type="number"
                value={values[key]}
                onChange={e => setValues(prev => ({ ...prev, [key]: e.target.value }))}
              />
            </div>
          ))}
        </div>

        <div className="flex gap-2 pt-2">
          <Button
            className="flex-1 bg-green-600 hover:bg-green-700"
            disabled={!hasAnyValue || hasInvalid || update.isPending}
            onClick={handleSave}
          >
            {update.isPending ? 'Saving…' : 'Save'}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
