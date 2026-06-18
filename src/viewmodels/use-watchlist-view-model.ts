import { useMemo } from 'react';

import { NEWS } from '@/data/news';
import { useStrings } from '@/i18n/use-strings';
import { useFavoritesActions, useFavIds } from '@/state/hooks/use-favorites';
import { useConn, useInstruments, useMarketActions, useRefreshing, useStatus } from '@/state/hooks/use-market';
import { useUiActions } from '@/state/hooks/use-ui';
import { useSort, useSortDir, useWatchIds, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { useWatchlistSummary } from '@/state/hooks/use-watchlist-summary';
import { decorateRows } from '@/utils/instrument-display';

// Watchlist ViewModel: composes the atomic hooks and derives (useMemo) the decorated rows and the 24h summary.
export function useWatchlistViewModel() {
  const instruments = useInstruments();
  const ids = useWatchIds();
  const sort = useSort();
  const sortDir = useSortDir();
  const favIds = useFavIds();
  const status = useStatus();
  const conn = useConn();
  const refreshing = useRefreshing();
  const { t, lang, locale } = useStrings();

  const { setSort, removeWatch, reorder } = useWatchlistActions();
  const { toggleFav } = useFavoritesActions();
  const { refresh, loadData } = useMarketActions();
  const { openPeek } = useUiActions();

  const rows = useMemo(() => decorateRows(ids, instruments, (id) => favIds.includes(id)), [ids, instruments, favIds]);

  const summary = useWatchlistSummary();

  return {
    t,
    lang,
    locale,
    news: NEWS[lang],
    status,
    conn,
    refreshing,
    rows,
    summary,
    sort,
    sortDir,
    setSort,
    toggleFav,
    removeWatch,
    reorder,
    refresh,
    retry: () => loadData(true),
    openPeek,
  };
}
