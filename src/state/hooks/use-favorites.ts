import { useStore } from '../store';

// Atomic hooks for the `favorites` slice: tiny selectors `(s) => s.something` so a component re-renders ONLY
// when the value it picks changes. One per data value + one for the actions object (stable). Components use
// these, never useStore directly (full explanation in use-watchlist.ts).
export const useFavIds = () => useStore((s) => s.favorites.ids);
export const useFavoritesActions = () => useStore((s) => s.favoritesActions);

/** Is this id a favorite? */
export const useIsFav = (id: string) => useStore((s) => s.favorites.ids.includes(id));
