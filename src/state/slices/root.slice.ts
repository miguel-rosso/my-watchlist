import type { StateCreator } from 'zustand';

import { alertsInitialState } from './alerts.slice';
import { favoritesInitialState } from './favorites.slice';
import { marketInitialState } from './market.slice';
import { sessionInitialState } from './session.slice';
import { settingsInitialState } from './settings.slice';
import { uiInitialState } from './ui.slice';
import { watchlistInitialState } from './watchlist.slice';
import type { RootState } from '../types';

// Root slice: a slice with ONLY actions (no data of its own) for things that touch several slices at once,
// like a hard reset. `resetAll` calls set() with every slice's initialState merged together.
// Same shape as every slice (full walkthrough in session.slice.ts).
export interface RootSlice {
  rootActions: {
    resetAll: () => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  RootSlice
>;

export const createRootSlice: SliceCreator = (set) => ({
  rootActions: {
    // Resets ALL slices to their initialState. When adding a slice, spread its `xxxInitialState` here. Does
    // not clear AsyncStorage; if needed, also call `useStore.persist.clearStorage()`.
    resetAll: () =>
      set(
        {
          ...sessionInitialState,
          ...marketInitialState,
          ...watchlistInitialState,
          ...favoritesInitialState,
          ...alertsInitialState,
          ...uiInitialState,
          ...settingsInitialState,
        },
        false,
        'root/resetAll',
      ),
  },
});
