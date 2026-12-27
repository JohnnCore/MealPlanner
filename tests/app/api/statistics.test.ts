import { NextRequest, NextResponse } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-server', () => ({ requireApiUserId: vi.fn() }));
vi.mock('@/services/statistics', () => ({ getStatistics: vi.fn() }));

import { GET } from '@/app/api/statistics/route';
import { requireApiUserId } from '@/lib/auth-server';
import { getStatistics } from '@/services/statistics';

const mockAuth = vi.mocked(requireApiUserId);
const mockGetStatistics = vi.mocked(getStatistics);

const request = (query: string) => new NextRequest(`http://localhost/api/statistics?${query}`);
const BASE = 'from=2026-09-01&to=2026-09-23&today=2026-09-23';

describe('GET /api/statistics', () => {
  it('returns 401 without a session and never touches the data layer', async () => {
    mockAuth.mockResolvedValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));

    const res = await GET(request(BASE));

    expect(res.status).toBe(401);
    expect(mockGetStatistics).not.toHaveBeenCalled();
  });

  it('returns 400 for an invalid or inverted range', async () => {
    mockAuth.mockResolvedValue('user-1');

    expect((await GET(request('from=nope&to=2026-09-23&today=2026-09-23'))).status).toBe(400);
    const inverted = await GET(request('from=2026-09-24&to=2026-09-23&today=2026-09-23'));
    expect(inverted.status).toBe(400);
    expect(mockGetStatistics).not.toHaveBeenCalled();
  });

  it('uses the authenticated user — never one from the query string — and forwards the filters', async () => {
    mockAuth.mockResolvedValue('user-1');
    mockGetStatistics.mockResolvedValue({ current: {} } as never);

    const res = await GET(
      request(
        `${BASE}&compare=true&mealType=DINNER&category=FISH&ingredientId=i1&recipeId=r1&userId=evil`,
      ),
    );

    expect(res.status).toBe(200);
    expect(mockGetStatistics).toHaveBeenCalledWith('user-1', {
      from: '2026-09-01',
      to: '2026-09-23',
      today: '2026-09-23',
      compare: true,
      mealType: 'DINNER',
      category: 'FISH',
      ingredientId: 'i1',
      recipeId: 'r1',
    });
  });
});
