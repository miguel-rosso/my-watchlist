import type { StateCreator } from 'zustand';

import type { RootState } from '../types';

// Favoritos: ids fijados, reordenables. Sin swipe (a diferencia de la watchlist).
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
  favorites: { ids: ['btc', 'nvda', 'eurusd'] },
};

const nameOf = (s: RootState, id: string) => s.market.instruments.find((x) => x.id === id)?.name ?? '';

export const createFavoritesSlice: SliceCreator = (set, get) => ({
  ...favoritesInitialState,
  favoritesActions: {
    toggleFav(id) {
      const has = get().favorites.ids.includes(id);
      const nm = nameOf(get(), id);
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
