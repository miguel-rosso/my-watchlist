import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

import { applyTheme } from '@/theme/apply-theme';
import { createAlertsSlice } from './slices/alerts.slice';
import { createFavoritesSlice } from './slices/favorites.slice';
import { createMarketSlice } from './slices/market.slice';
import { createRootSlice } from './slices/root.slice';
import { createSessionSlice } from './slices/session.slice';
import { createSettingsSlice } from './slices/settings.slice';
import { createUiSlice } from './slices/ui.slice';
import { createWatchlistSlice } from './slices/watchlist.slice';
import { persistStorage } from './storage';
import type { RootState } from './types';

// What to persist. NEVER actions (non-serializable functions) nor transient state
// (instruments, overlays, toast). `session.screen` IS persisted so the session survives
// a restart; `hydrated` is NOT (always starts false and the middleware flips it once
// rehydration finishes). Exported (not closures) so they can be tested.
export const partialize = (s: RootState) => ({
  session: { screen: s.session.screen },
  watchlist: { ids: s.watchlist.ids, sort: s.watchlist.sort, sortDir: s.watchlist.sortDir },
  favorites: { ids: s.favorites.ids },
  alerts: { items: s.alerts.items },
  settings: { theme: s.settings.theme, lang: s.settings.lang },
});

// persist's default merge is shallow at the top level: it would replace each slice's
// whole object and lose the non-persisted fields. We merge slice by slice. `session`
// takes `screen` from the persisted state and keeps `hydrated: false` from the fresh state.
export const mergePersisted = (persisted: unknown, current: RootState): RootState => {
  const p = (persisted ?? {}) as Partial<RootState>;
  return {
    ...current,
    session: { ...current.session, ...p.session },
    watchlist: { ...current.watchlist, ...p.watchlist },
    favorites: { ...current.favorites, ...p.favorites },
    alerts: { ...current.alerts, ...p.alerts },
    settings: { ...current.settings, ...p.settings },
  };
};

// Global store combining all slices.
//
// `create<RootState>()(...)` with the double `()` is mandatory in Zustand v5 + TS.
// Middlewares (outermost to innermost): devtools → persist → slice creators.
export const useStore = create<RootState>()(
  devtools(
    persist(
      (...a) => ({
        ...createRootSlice(...a),
        ...createSessionSlice(...a),
        ...createMarketSlice(...a),
        ...createWatchlistSlice(...a),
        ...createFavoritesSlice(...a),
        ...createAlertsSlice(...a),
        ...createUiSlice(...a),
        ...createSettingsSlice(...a),
      }),
      {
        name: 'mywatchlist-store',
        storage: persistStorage,
        version: 1,
        partialize,
        merge: mergePersisted,
        // After rehydrating: apply the persisted theme (dark-first if there's nothing),
        // release the splash and, if the persisted session was already authenticated,
        // reload the feed (it isn't persisted; in login() this happens on sign-in).
        onRehydrateStorage: () => (state) => {
          if (!state) return;
          applyTheme(state.settings.theme);
          state.sessionActions.setHydrated();
          if (state.session.screen === 'app') state.marketActions.loadData();
        },
      },
    ),
    { name: 'MyWatchlistStore', enabled: __DEV__ },
  ),
);
