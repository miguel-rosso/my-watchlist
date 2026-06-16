import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

import { applyTheme } from '@/theme/apply-theme';
import { createAlertsSlice } from './slices/alerts.slice';
import { createCounterSlice } from './slices/counter.slice';
import { createFavoritesSlice } from './slices/favorites.slice';
import { createMarketSlice } from './slices/market.slice';
import { createRootSlice } from './slices/root.slice';
import { createSessionSlice } from './slices/session.slice';
import { createSettingsSlice } from './slices/settings.slice';
import { createUiSlice } from './slices/ui.slice';
import { createWatchlistSlice } from './slices/watchlist.slice';
import { persistStorage } from './storage';
import type { RootState } from './types';

// Store global combinando todos los slices.
//
// `create<RootState>()(...)` con doble `()` es obligatorio en Zustand v5 + TS.
// Middlewares (de fuera hacia dentro): devtools → persist → creadores de slices.
export const useStore = create<RootState>()(
  devtools(
    persist(
      (...a) => ({
        ...createCounterSlice(...a),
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
        // Qué persistir. NUNCA acciones (funciones no serializables) ni estado
        // transitorio (instruments, overlays, toast, screen). Sólo lo duradero.
        partialize: (s) => ({
          watchlist: { ids: s.watchlist.ids, sort: s.watchlist.sort, sortDir: s.watchlist.sortDir },
          favorites: { ids: s.favorites.ids },
          alerts: { items: s.alerts.items },
          settings: { theme: s.settings.theme, lang: s.settings.lang },
          ui: { tab: s.ui.tab },
        }),
        // El merge por defecto de persist es shallow al primer nivel: reemplazaría
        // el objeto `ui` entero por `{ tab }` y perdería el resto. Mergeamos cada
        // slice por separado para conservar los defaults de los campos no persistidos.
        merge: (persisted, current) => {
          const p = (persisted ?? {}) as Partial<RootState>;
          return {
            ...current,
            watchlist: { ...current.watchlist, ...p.watchlist },
            favorites: { ...current.favorites, ...p.favorites },
            alerts: { ...current.alerts, ...p.alerts },
            settings: { ...current.settings, ...p.settings },
            ui: { ...current.ui, ...p.ui },
          };
        },
        // Tras rehidratar: aplica el tema persistido (dark-first si no hay nada) y
        // libera el splash. Corre también en primer arranque con el estado inicial.
        onRehydrateStorage: () => (state) => {
          if (!state) return;
          applyTheme(state.settings.theme);
          state.sessionActions.setHydrated();
        },
      },
    ),
    { name: 'MyWatchlistStore', enabled: __DEV__ },
  ),
);
