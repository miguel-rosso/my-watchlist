import type { StateCreator } from 'zustand';

import { alertsInitialState } from './alerts.slice';
import { counterInitialState } from './counter.slice';
import { favoritesInitialState } from './favorites.slice';
import { marketInitialState } from './market.slice';
import { sessionInitialState } from './session.slice';
import { settingsInitialState } from './settings.slice';
import { uiInitialState } from './ui.slice';
import { watchlistInitialState } from './watchlist.slice';
import type { RootState } from '../types';

// Slice raíz para acciones que tocan varios slices a la vez (logout duro, tests…).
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
    // Devuelve TODOS los slices a su initialState. Al añadir un slice nuevo,
    // spreadéa aquí su `xxxInitialState`. No limpia AsyncStorage; si hace falta,
    // llamar además a `useStore.persist.clearStorage()`.
    resetAll: () =>
      set(
        {
          ...counterInitialState,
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
