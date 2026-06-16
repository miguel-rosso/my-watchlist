import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { useFlash, useInstruments } from '@/state/hooks/use-market';
import { useCat, useQuery, useSearchView, useUiActions } from '@/state/hooks/use-ui';
import { useWatchIds, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { buildHeatmap, changePct, type HeatTile } from '@/utils/format';

// ViewModel de búsqueda: filtra por categoría y query, y deriva top-movers + tiles
// del heatmap. La membresía en watchlist alimenta el botón Add/Added.
export function useSearchViewModel() {
  const instruments = useInstruments();
  const watchIds = useWatchIds();
  const flash = useFlash();
  const query = useQuery();
  const cat = useCat();
  const searchView = useSearchView();
  const { t, locale } = useStrings();
  const { setQuery, setCat, setSearchView } = useUiActions();
  const { toggleWatch } = useWatchlistActions();

  const q = query.trim().toLowerCase();

  const filtered = useMemo(
    () => instruments.filter((x) => cat === 'all' || x.type === cat),
    [instruments, cat],
  );

  const results = useMemo<DecoratedInstrument[]>(() => {
    if (!q) return [];
    return filtered
      .filter((x) => x.name.toLowerCase().includes(q) || x.symbol.toLowerCase().includes(q))
      .map((x) => ({ ...x, chg: changePct(x), up: changePct(x) >= 0, isFav: false, flash: flash[x.id] }));
  }, [q, filtered, flash]);

  const topMovers = useMemo<DecoratedInstrument[]>(() => {
    return [...filtered]
      .sort((a, b) => Math.abs(changePct(b)) - Math.abs(changePct(a)))
      .slice(0, 7)
      .map((x) => ({ ...x, chg: changePct(x), up: changePct(x) >= 0, isFav: false, flash: flash[x.id] }));
  }, [filtered, flash]);

  const heatTiles = useMemo<HeatTile[]>(() => buildHeatmap(filtered), [filtered]);

  const watchedSet = useMemo(() => new Set(watchIds), [watchIds]);

  return {
    t,
    locale,
    query,
    cat,
    searchView,
    isSearching: q.length > 0,
    results,
    topMovers,
    heatTiles,
    isWatched: (id: string) => watchedSet.has(id),
    setQuery,
    setCat,
    setSearchView,
    toggleWatch,
  };
}
