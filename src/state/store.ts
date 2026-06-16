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

// Qué persistir. NUNCA acciones (funciones no serializables) ni estado transitorio
// (instruments, overlays, toast). `session.screen` SÍ se persiste para que la sesión
// sobreviva al reinicio; `hydrated` NO (siempre arranca en false y lo activa el
// middleware al terminar de rehidratar). Exportadas (no closures) para poder testearlas.
export const partialize = (s: RootState) => ({
  session: { screen: s.session.screen },
  watchlist: { ids: s.watchlist.ids, sort: s.watchlist.sort, sortDir: s.watchlist.sortDir },
  favorites: { ids: s.favorites.ids },
  alerts: { items: s.alerts.items },
  settings: { theme: s.settings.theme, lang: s.settings.lang },
});

// El merge por defecto de persist es shallow al primer nivel: reemplazaría el objeto
// de cada slice entero y perdería los campos no persistidos. Mergeamos slice a slice.
// `session` toma `screen` de lo persistido y conserva `hydrated: false` del estado fresco.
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

// Store global combinando todos los slices.
//
// `create<RootState>()(...)` con doble `()` es obligatorio en Zustand v5 + TS.
// Middlewares (de fuera hacia dentro): devtools → persist → creadores de slices.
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
        // Tras rehidratar: aplica el tema persistido (dark-first si no hay nada),
        // libera el splash y, si la sesión persistida ya estaba autenticada, recarga
        // el feed (no se persiste; en login() esto ocurre al iniciar sesión).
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
