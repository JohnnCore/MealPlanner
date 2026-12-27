'use client';

import { useState } from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { NutrientKey } from '@/constants/statistics';
import { NUTRIENT_BY_KEY } from '@/constants/statistics';
import { NUTRIENT_KEYS } from '@/constants/statistics';
import type { PeriodStatsDTO } from '@/types/statistics';

import { NutrientTrendCard } from './NutrientTrendCard';

/** Calories and protein have their own charts above; this one lets you trace any other nutrient over time. */
const EXPLORABLE: NutrientKey[] = NUTRIENT_KEYS.filter(
  key => key !== 'calories' && key !== 'protein',
);

interface NutrientExplorerCardProps {
  current: PeriodStatsDTO;
  previous: PeriodStatsDTO | null;
}

export function NutrientExplorerCard({ current, previous }: NutrientExplorerCardProps) {
  const [nutrient, setNutrient] = useState<NutrientKey>('carbs');

  return (
    <NutrientTrendCard
      action={
        <Select value={nutrient} onValueChange={v => setNutrient(v as NutrientKey)}>
          <SelectTrigger aria-label="Nutrient to plot" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXPLORABLE.map(key => (
              <SelectItem key={key} value={key}>
                {NUTRIENT_BY_KEY[key].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
      current={current}
      nutrient={nutrient}
      previous={previous}
    />
  );
}
