import type { StateCreator } from 'zustand';

import { DEFAULT_FAVORITE_IDS } from '@/state/defaults';
import { nameOf } from '@/state/selectors/instrument-name';
import type { RootState } from '../types';

// Favorites: pinned ids, reorderable. No swipe (unlike the watchlist).
// This slice = DATA (`favorites`) + ACTIONS (`favoritesActions`) that change it. Inside an action, set()
// writes state and get() reads it. Same shape as every slice (full walkthrough in session.slice.ts).
export interface FavoritesSlice {
  favorites: {
    ids: string[];
  };
  favoritesActions: {
    toggleFav: (id: string) => void;
    reorder: (ids: string[]) => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  FavoritesSlice
>;

export const favoritesInitialState: Pick<FavoritesSlice, 'favorites'> = {
  favorites: { ids: DEFAULT_FAVORITE_IDS },
};

export const createFavoritesSlice: SliceCreator = (set, get) => ({
  ...favoritesInitialState,
  favoritesActions: {
    toggleFav(id) {
      const has = get().favorites.ids.includes(id);
      const nm = nameOf(get(), id);
      // Immutable toggle: filter out to remove, or prepend to add — always a new array.
      set(
        (s) => ({
          favorites: { ids: has ? s.favorites.ids.filter((x) => x !== id) : [id, ...s.favorites.ids] },
        }),
        false,
        'favorites/toggle',
      );
      get().uiActions.showToast(
        has
          ? { kind: 'favoff', titleKey: 'tRemovedFav', sub: nm }
          : { kind: 'fav', titleKey: 'tAddedFav', sub: nm },
      );
    },

    reorder(ids) {
      set({ favorites: { ids } }, false, 'favorites/reorder');
    },
  },
});
