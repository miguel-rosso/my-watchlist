import { useStore } from '../store';

// Hooks atómicos del slice `favorites`.
export const useFavIds = () => useStore((s) => s.favorites.ids);
export const useFavoritesActions = () => useStore((s) => s.favoritesActions);

/** ¿Es este id favorito? */
export const useIsFav = (id: string) => useStore((s) => s.favorites.ids.includes(id));
