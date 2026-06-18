import { useStore } from '../store';

// Atomic hooks for the `watchlist` slice. Each calls useStore with a SELECTOR `(s) => s.something`, so the
// component re-renders ONLY when that exact value changes (Zustand compares by ===). This is why components
// never call useStore directly: a selector returning a fresh object every time would re-render constantly.
// Rule of thumb: select a primitive (string/number/boolean) or the stable actions object.
export const useWatchIds = () => useStore((s) => s.watchlist.ids);
export const useSort = () => useStore((s) => s.watchlist.sort);
export const useSortDir = () => useStore((s) => s.watchlist.sortDir);
export const useWatchlistActions = () => useStore((s) => s.watchlistActions);

/** Is this id in the watchlist? (primitive → re-render only on change). */
export const useIsWatched = (id: string) => useStore((s) => s.watchlist.ids.includes(id));
