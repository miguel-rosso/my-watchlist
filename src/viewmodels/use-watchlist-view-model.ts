import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import { useFavoritesActions, useFavIds } from '@/state/hooks/use-favorites';
import { useConn, useInstruments, useMarketActions, useRefreshing, useStatus } from '@/state/hooks/use-market';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';
import { useUiActions } from '@/state/hooks/use-ui';
import { useSort, useSortDir, useWatchIds, useWatchlistActions } from '@/state/hooks/use-watchlist';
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
  const theme = useTheme();
  const { t, lang, locale } = useStrings();

  const { setSort, removeWatch, reorder } = useWatchlistActions();
  const { toggleFav } = useFavoritesActions();
  const { toggleTheme } = useSettingsActions();
  const { refresh, loadData } = useMarketActions();
  const { openPeek } = useUiActions();

  const rows = useMemo(() => decorateRows(ids, instruments, (id) => favIds.includes(id)), [ids, instruments, favIds]);

  const summary = useMemo(() => {
    const n = rows.length;
    const avg = n ? rows.reduce((acc, r) => acc + r.chg, 0) / n : 0;
    const gainers = rows.filter((r) => r.up).length;
    return { n, avg, gainers, decliners: n - gainers, up: avg >= 0 };
  }, [rows]);

  return {
    t,
    lang,
    locale,
    theme,
    status,
    conn,
    refreshing,
    instruments,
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
    toggleTheme,
  };
}
