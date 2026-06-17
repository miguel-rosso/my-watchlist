import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { useBrowseError, useBrowsing, useCategoryIds, useInstruments, useMarketActions, useSearchError, useSearchResults, useSearching } from '@/state/hooks/use-market';
import { useCat, useQuery, useSearchView, useUiActions } from '@/state/hooks/use-ui';
import { useWatchIds, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { buildHeatmap, decorate, type HeatTile } from '@/utils/instrument-display';

// Search ViewModel: tab = crypto category (browseCategory on change); /search drives `results`
// (debounced). top-movers + heatmap are computed over the active tab's coins. Watchlist membership
// feeds the Add/Added button.
export function useSearchViewModel() {
  const instruments = useInstruments();
  const watchIds = useWatchIds();
  const query = useQuery();
  const cat = useCat();
  const catIds = useCategoryIds(cat);
  const searchResults = useSearchResults();
  const searching = useSearching();
  const browsing = useBrowsing();
  const searchError = useSearchError();
  const browseError = useBrowseError();
  const searchView = useSearchView();
  const { t, locale } = useStrings();
  const { setQuery, setCat, setSearchView, openPeek } = useUiActions();
  const { browseCategory, runSearch, addSearched } = useMarketActions();
  const { toggleWatch } = useWatchlistActions();

  // Browse the active category whenever it changes (fills categoryIds[cat]).
  useEffect(() => {
    browseCategory(cat);
  }, [cat, browseCategory]);

  // Debounce the search call (the slice intentionally doesn't debounce).
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const q = query.trim();
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!q) return;
    timer.current = setTimeout(() => runSearch(q), 280);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q, runSearch]);

  const byId = useMemo(() => new Map(instruments.map((x) => [x.id, x])), [instruments]);

  // Coins for the active tab: ids stored by browseCategory, resolved against loaded instruments.
  const tabCoins = useMemo(
    () => catIds.map((id) => byId.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [catIds, byId],
  );

  const topMovers = useMemo<DecoratedInstrument[]>(
    () =>
      tabCoins
        .map((x) => decorate(x))
        .sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg))
        .slice(0, 7),
    [tabCoins],
  );

  const heatTiles = useMemo<HeatTile[]>(() => buildHeatmap(tabCoins), [tabCoins]);

  const watchedSet = useMemo(() => new Set(watchIds), [watchIds]);

  const retrySearch = useCallback(() => runSearch(q), [q, runSearch]);
  const retryBrowse = useCallback(() => browseCategory(cat), [cat, browseCategory]);

  return {
    t,
    locale,
    query,
    cat,
    searchView,
    isSearching: q.length > 0,
    searching,
    browsing,
    searchError,
    browseError,
    results: searchResults,
    topMovers,
    heatTiles,
    isWatched: (id: string) => watchedSet.has(id),
    setQuery,
    setCat,
    setSearchView,
    addSearched,
    toggleWatch,
    openPeek,
    retrySearch,
    retryBrowse,
  };
}
