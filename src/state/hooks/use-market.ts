import type { Instrument } from '@/models/domain/instrument';
import type { SearchResult } from '@/services/market/market-api';
import { useStore } from '../store';

// Atomic hooks for the `market` slice: tiny selectors `(s) => s.something` so a component re-renders ONLY
// when the value it picks changes. One per data value + one for the actions object (stable). Components use
// these, never useStore directly (full explanation in use-watchlist.ts). The per-id hooks below subscribe to
// just one instrument so a tick only re-renders that row, not the whole list.
export const useInstruments = () => useStore((s) => s.market.instruments);
export const useStatus = () => useStore((s) => s.market.status);
export const useConn = () => useStore((s) => s.market.conn);
export const useRefreshing = () => useStore((s) => s.market.refreshing);
export const useMarketActions = () => useStore((s) => s.marketActions);

/**
 * Flash direction for ONE instrument (primitive 'up'|'down'|undefined). Per-id subscription means
 * tick/flashClear only re-renders rows whose flash changed, not the whole list (vs. the old full-map `useFlash()`).
 */
export const useFlashDir = (id: string | null | undefined): 'up' | 'down' | undefined =>
  useStore((s) => (id ? s.market.flash[id] : undefined));

/** A single instrument by id (stable reference unless its price changes). */
export const useInstrument = (id: string | null | undefined): Instrument | undefined =>
  useStore((s) => (id ? s.market.instruments.find((x) => x.id === id) : undefined));

/** Browse result ids for a category key ('all'|'layer1'|...). Stable [] when not yet fetched. */
const EMPTY_IDS: string[] = [];
export const useCategoryIds = (cat: string): string[] =>
  useStore((s) => s.market.categoryIds[cat] ?? EMPTY_IDS);

/** Current search results (array ref changes only when a search resolves). */
export const useSearchResults = (): SearchResult[] => useStore((s) => s.market.searchResults);

/** Whether a search request is in flight. */
export const useSearching = (): boolean => useStore((s) => s.market.searching);

/** Whether a browseCategory request is in flight. */
export const useBrowsing = (): boolean => useStore((s) => s.market.browsing);

/** Whether the last /search request failed (vs. a genuinely empty result). */
export const useSearchError = (): boolean => useStore((s) => s.market.searchError);

/** Whether the last browseCategory request failed (vs. a genuinely empty category). */
export const useBrowseError = (): boolean => useStore((s) => s.market.browseError);

/** Whether the detail chart fetch failed for this id+range (primitive boolean for === comparison). */
export const useDetailError = (id: string | null | undefined, range: string): boolean =>
  useStore((s) => (id ? Boolean(s.market.detailError[`${id}:${range}`]) : false));
