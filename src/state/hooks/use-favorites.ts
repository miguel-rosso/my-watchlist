import { useStore } from '../store';

// Atomic hooks for the `favorites` slice.
export const useFavIds = () => useStore((s) => s.favorites.ids);
export const useFavoritesActions = () => useStore((s) => s.favoritesActions);

/** Is this id a favorite? */
export const useIsFav = (id: string) => useStore((s) => s.favorites.ids.includes(id));
