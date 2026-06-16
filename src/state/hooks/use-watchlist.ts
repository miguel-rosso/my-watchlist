import { useStore } from '../store';

// Hooks atómicos del slice `watchlist`.
export const useWatchIds = () => useStore((s) => s.watchlist.ids);
export const useSort = () => useStore((s) => s.watchlist.sort);
export const useSortDir = () => useStore((s) => s.watchlist.sortDir);
export const useWatchlistActions = () => useStore((s) => s.watchlistActions);

/** ¿Está este id en la watchlist? (primitivo → re-render sólo al cambiar). */
export const useIsWatched = (id: string) => useStore((s) => s.watchlist.ids.includes(id));
