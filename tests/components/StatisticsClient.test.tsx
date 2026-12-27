// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/statistics', () => ({ fetchStatistics: vi.fn() }));
vi.mock('@/actions/ingredients/actions', () => ({ updateIngredientNutritionAction: vi.fn() }));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { StatisticsClient } from '@/app/statistics/StatisticsClient';
import { NUTRIENT_KEYS } from '@/constants/statistics';
import { fetchStatistics } from '@/lib/api/statistics';
import { useStatisticsFilterStore } from '@/stores/statisticsFilterStore';
import type { NutrientTotals, PeriodStatsDTO, StatisticsDTO } from '@/types/statistics';

const mockFetch = vi.mocked(fetchStatistics);

const OPTIONS = {
  recipes: [{ id: 'r1', title: 'Chicken bowl' }],
  ingredients: [{ id: 'i1', name: 'Chicken', icon: '🍗' }],
};

const totals = (overrides: Partial<NutrientTotals> = {}): NutrientTotals => ({
  ...(Object.fromEntries(NUTRIENT_KEYS.map(key => [key, null])) as NutrientTotals),
  ...overrides,
});

function period(mealTotal: number): PeriodStatsDTO {
  const zero = Object.fromEntries(
    NUTRIENT_KEYS.map(key => [key, 0]),
  ) as PeriodStatsDTO['daily'][number]['nutrients'];
  return {
    range: { from: '2026-09-21', to: '2026-09-22', days: 2 },
    daily: [
      { date: '2026-09-21', meals: 1, nutrients: { ...zero, calories: 460, protein: 62 } },
      { date: '2026-09-22', meals: 0, nutrients: zero },
    ],
    totals: mealTotal ? totals({ calories: 460, protein: 62, carbs: 30, fats: 10 }) : totals(),
    dailyAverage: mealTotal ? totals({ calories: 230, protein: 31, carbs: 15, fats: 5 }) : totals(),
    meals: {
      total: mealTotal,
      perDay: mealTotal / 2,
      byType: { BREAKFAST: 0, LUNCH: mealTotal, DINNER: 0 },
    },
  };
}

function statistics(mealTotal: number): StatisticsDTO {
  return {
    current: period(mealTotal),
    previous: null,
    ingredients: mealTotal
      ? [
          {
            ingredientId: 'i1',
            name: 'Chicken',
            icon: '🍗',
            category: 'MEAT',
            quantity: 300,
            unit: 'GRAM',
            uses: 2,
          },
        ]
      : [],
    categories: [],
    dataGaps: { missingNutrition: [], unconvertibleUnits: [] },
    pantry: { totalItems: 0, expiringSoon: [], longestInPantry: [] },
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StatisticsClient filterOptions={OPTIONS} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  sessionStorage.clear();
  useStatisticsFilterStore.getState().reset();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('StatisticsClient', () => {
  it('shows a loading skeleton while the request is in flight', () => {
    mockFetch.mockReturnValue(new Promise(() => undefined));
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading statistics' })).toBeTruthy();
  });

  it('renders the numbers once loaded', async () => {
    mockFetch.mockResolvedValue(statistics(1));
    renderPage();

    expect(await screen.findByText('Total calories')).toBeTruthy();
    expect(screen.getAllByText('460 kcal').length).toBeGreaterThan(0);
    expect(screen.getByText('Most consumed ingredients')).toBeTruthy();
    expect(screen.getByText('300 g')).toBeTruthy();
    expect(screen.queryByRole('status', { name: 'Loading statistics' })).toBeNull();
  });

  it('shows the empty state — and how to get data — when nothing was cooked', async () => {
    mockFetch.mockResolvedValue(statistics(0));
    renderPage();

    expect(await screen.findByText('No consumption data for this period yet.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Go to the Meal Planner' }).getAttribute('href')).toBe(
      '/planner',
    );
  });

  it('shows a friendly error and retries on demand', async () => {
    mockFetch.mockRejectedValueOnce(new Error('boom')).mockResolvedValue(statistics(1));
    renderPage();

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(/couldn.t load your statistics/i)).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Total calories')).toBeTruthy();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('notes incomplete nutrition data without hiding the rest of the dashboard', async () => {
    mockFetch.mockResolvedValue({
      ...statistics(1),
      dataGaps: {
        missingNutrition: [
          { ingredientId: 'i2', name: 'Mystery sauce', icon: '🥫', editable: true },
        ],
        unconvertibleUnits: [{ ingredientId: 'i3', name: 'Olive oil', icon: '🫒' }],
      },
    });
    renderPage();

    expect(await screen.findByText(/may be incomplete/i)).toBeTruthy();
    expect(screen.getByText('Mystery sauce')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add values' })).toBeTruthy();
    expect(screen.getByText('Total calories')).toBeTruthy();
  });

  it('requests the last 30 days by default, ending on the user’s today', async () => {
    mockFetch.mockResolvedValue(statistics(1));
    renderPage();
    await screen.findByText('Total calories');

    const query = mockFetch.mock.calls[0][0];
    expect(query.to).toBe(query.today);
    expect(query.compare).toBe(false);
    const days = (Date.parse(query.to) - Date.parse(query.from)) / 86_400_000 + 1;
    expect(days).toBe(30);
  });

  it('refetches with the new query when a filter changes', async () => {
    mockFetch.mockResolvedValue(statistics(1));
    renderPage();
    await screen.findByText('Total calories');

    await userEvent.click(screen.getByRole('switch', { name: /compare with previous period/i }));

    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    expect(mockFetch.mock.calls[1][0].compare).toBe(true);
  });

  it('applies persisted meal-type/ingredient filters and can reset them', async () => {
    useStatisticsFilterStore.setState({ mealType: 'DINNER', ingredientId: 'i1', preset: 'last7' });
    mockFetch.mockResolvedValue(statistics(1));
    renderPage();
    await screen.findByText('Total calories');

    const query = mockFetch.mock.calls[0][0];
    expect(query).toMatchObject({ mealType: 'DINNER', ingredientId: 'i1' });
    expect((Date.parse(query.to) - Date.parse(query.from)) / 86_400_000 + 1).toBe(7);

    await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }));

    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    const reset = mockFetch.mock.calls[1][0];
    expect(reset.mealType).toBeUndefined();
    expect(reset.ingredientId).toBeUndefined();
  });

  it('asks for a complete range instead of querying when a custom range is incomplete', async () => {
    useStatisticsFilterStore.setState({ preset: 'custom', customFrom: '', customTo: '' });
    renderPage();

    expect(await screen.findByText('Pick a start and an end date.')).toBeTruthy();
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe('statistics filter store', () => {
  it('keeps the filters in sessionStorage for the session', () => {
    useStatisticsFilterStore.getState().setMealType('LUNCH');
    useStatisticsFilterStore.getState().setCustomRange('2026-09-01', '2026-09-10');

    const stored = JSON.parse(sessionStorage.getItem('statistics-filters') ?? '{}');
    expect(stored.state).toMatchObject({
      mealType: 'LUNCH',
      preset: 'custom',
      customFrom: '2026-09-01',
      customTo: '2026-09-10',
    });
  });
});
