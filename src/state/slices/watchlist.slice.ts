import type { StateCreator } from 'zustand';

import { DEFAULT_WATCHLIST_IDS } from '@/state/defaults';
import { sortIds } from '@/utils/format';
import { nameOf } from '@/state/selectors/instrument-name';
import type { RootState } from '../types';

// The watchlist: sortable ids + sort criterion. Manual ordering (reorder) cancels the sort (sort = null).
// This slice = DATA (`watchlist`) + ACTIONS (`watchlistActions`). Inside an action, set() writes, get() reads.
// Same shape as every slice (full walkthrough in session.slice.ts).
export type SortField = 'change' | 'price' | 'name' | null;

export interface WatchlistSlice {
  watchlist: {
    ids: string[];
    sort: SortField;
    sortDir: 'asc' | 'desc';
    /** True once the one-time "green" seed has run (so a fresh install seeds gainers exactly once). */
    seeded: boolean;
  };
  watchlistActions: {
    setSort: (field: 'change' | 'price' | 'name') => void;
    addWatch: (id: string) => void;
    removeWatch: (id: string) => void;
    toggleWatch: (id: string) => void;
    reorder: (ids: string[]) => void;
    /** Replace the watchlist with the first-run seed and mark it seeded (called by market.loadData). */
    seedWatchlist: (ids: string[]) => void;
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
    // Static fallback list (offline / seed failure). Default sort is % change ↓ so gainers float to the top.
    ids: DEFAULT_WATCHLIST_IDS,
    sort: 'change',
    sortDir: 'desc',
    seeded: false,
  },
};

export const createWatchlistSlice: SliceCreator = (set, get) => ({
  ...watchlistInitialState,
  watchlistActions: {
    setSort(field) {
      set(
        (s) => {
          const dir = s.watchlist.sort === field && s.watchlist.sortDir === 'desc' ? 'asc' : 'desc';
          const byId = (id: string) => s.market.instruments.find((x) => x.id === id);
          const ids = sortIds(s.watchlist.ids, byId, field, dir);
          return { watchlist: { ...s.watchlist, ids, sort: field, sortDir: dir } };
        },
        false,
        'watchlist/setSort',
      );
    },

    addWatch(id) {
      if (get().watchlist.ids.includes(id)) return; // guard: read current state with get() before writing
      const nm = nameOf(get(), id);
      // Immutable update: build a NEW array ([id, ...old]) instead of mutating; Zustand diffs by reference.
      set((s) => ({ watchlist: { ...s.watchlist, ids: [id, ...s.watchlist.ids] } }), false, 'watchlist/add');
      get().uiActions.showToast({ kind: 'add', titleKey: 'tAddedWl', sub: nm }); // side effect after the write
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
      set((s) => ({ watchlist: { ...s.watchlist, ids, sort: null } }), false, 'watchlist/reorder');
    },

    seedWatchlist(ids) {
      // First-run "green" seed: keep the default sort so gainers stay on top, just swap the ids.
      set((s) => ({ watchlist: { ...s.watchlist, ids, seeded: true } }), false, 'watchlist/seed');
    },
  },
});
