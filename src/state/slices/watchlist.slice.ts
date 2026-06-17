import type { StateCreator } from 'zustand';

import { sortIds } from '@/utils/format';
import type { RootState } from '../types';

// The watchlist: sortable ids + sort criterion. Manual ordering (reorder) cancels
// the sort (sort = null), just like the prototype.
export type SortField = 'change' | 'price' | 'name' | null;

export interface WatchlistSlice {
  watchlist: {
    ids: string[];
    sort: SortField;
    sortDir: 'asc' | 'desc';
  };
  watchlistActions: {
    setSort: (field: 'change' | 'price' | 'name') => void;
    addWatch: (id: string) => void;
    removeWatch: (id: string) => void;
    toggleWatch: (id: string) => void;
    reorder: (ids: string[]) => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  WatchlistSlice
>;

export const watchlistInitialState: Pick<WatchlistSlice, 'watchlist'> = {
  watchlist: {
    // Seeded already in the default sort (% change ↓) so the highlighted pill matches
    // the initial row order on first launch (rows render in `ids` order; setSort reorders).
    ids: ['nvda', 'btc', 'eth', 'aapl', 'xau', 'msft', 'eurusd', 'googl', 'tsla', 'sol'],
    sort: 'change',
    sortDir: 'desc',
  },
};

const nameOf = (s: RootState, id: string) => s.market.instruments.find((x) => x.id === id)?.name ?? '';

export const createWatchlistSlice: SliceCreator = (set, get) => ({
  ...watchlistInitialState,
  watchlistActions: {
    setSort(field) {
      set(
        (s) => {
          const dir = s.watchlist.sort === field && s.watchlist.sortDir === 'desc' ? 'asc' : 'desc';
          const byId = (id: string) => s.market.instruments.find((x) => x.id === id);
          const ids = sortIds(s.watchlist.ids, byId, field, dir);
          return { watchlist: { ids, sort: field, sortDir: dir } };
        },
        false,
        'watchlist/setSort',
      );
    },

    addWatch(id) {
      if (get().watchlist.ids.includes(id)) return;
      const nm = nameOf(get(), id);
      set((s) => ({ watchlist: { ...s.watchlist, ids: [id, ...s.watchlist.ids] } }), false, 'watchlist/add');
      get().uiActions.showToast({ kind: 'add', titleKey: 'tAddedWl', sub: nm });
    },

    removeWatch(id) {
      const nm = nameOf(get(), id);
      set(
        (s) => ({ watchlist: { ...s.watchlist, ids: s.watchlist.ids.filter((x) => x !== id) } }),
        false,
        'watchlist/remove',
      );
      get().uiActions.showToast({ kind: 'remove', titleKey: 'tRemovedWl', sub: nm });
    },

    toggleWatch(id) {
      const { watchlistActions } = get();
      if (get().watchlist.ids.includes(id)) watchlistActions.removeWatch(id);
      else watchlistActions.addWatch(id);
    },

    reorder(ids) {
      // Manual ordering: cancels the active sort.
      set((s) => ({ watchlist: { ...s.watchlist, ids, sort: null } }), false, 'watchlist/reorder');
    },
  },
});
