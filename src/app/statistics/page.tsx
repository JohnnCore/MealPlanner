import { requireUserId } from '@/lib/auth-server';
import { getStatisticsFilterOptions } from '@/server/statistics/queries';

import { StatisticsClient } from './StatisticsClient';

/**
 * Only the filter options are fetched here. The statistics themselves depend on the user's
 * calendar "today" (e.g. "last 7 days"), which only the browser knows — resolving it on the
 * server would shift days around midnight — so `StatisticsClient` queries them via the API.
 */
export default async function StatisticsPage() {
  const userId = await requireUserId();
  const filterOptions = await getStatisticsFilterOptions(userId);

  return <StatisticsClient filterOptions={filterOptions} />;
}
