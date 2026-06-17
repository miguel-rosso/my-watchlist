import { useStore } from '../store';

// Atomic hooks for the `watchlist` slice.
export const useWatchIds = () => useStore((s) => s.watchlist.ids);
export const useSort = () => useStore((s) => s.watchlist.sort);
export const useSortDir = () => useStore((s) => s.watchlist.sortDir);
export const useWatchlistActions = () => useStore((s) => s.watchlistActions);

/** Is this id in the watchlist? (primitive → re-render only on change). */
export const useIsWatched = (id: string) => useStore((s) => s.watchlist.ids.includes(id));
