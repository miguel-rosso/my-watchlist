import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { DecoratedInstrument, Instrument } from '@/models/domain/instrument';
import { useFavoritesActions, useFavIds } from '@/state/hooks/use-favorites';
import { useConn, useFlash, useInstruments, useMarketActions, useRefreshing, useStatus } from '@/state/hooks/use-market';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';
import { useUiActions } from '@/state/hooks/use-ui';
import { useSort, useSortDir, useWatchIds, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { changePct } from '@/utils/format';

// ViewModel del watchlist: compone los hooks atómicos y deriva (useMemo) las filas
// decoradas y el resumen 24h. Las Views nunca tocan el store directamente.
export function useWatchlistViewModel() {
  const instruments = useInstruments();
  const ids = useWatchIds();
  const sort = useSort();
  const sortDir = useSortDir();
  const favIds = useFavIds();
  const flash = useFlash();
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

  const byId = useMemo(() => new Map<string, Instrument>(instruments.map((x) => [x.id, x])), [instruments]);

  const rows = useMemo<DecoratedInstrument[]>(
    () =>
      ids
        .map((id) => byId.get(id))
        .filter((x): x is Instrument => Boolean(x))
        .map((x) => {
          const chg = changePct(x);
          return { ...x, chg, up: chg >= 0, isFav: favIds.includes(x.id), flash: flash[x.id] };
        }),
    [ids, byId, favIds, flash],
  );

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
