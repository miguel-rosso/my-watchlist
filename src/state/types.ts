import type { CounterSlice } from './slices/counter.slice';
import type { AlertsSlice } from './slices/alerts.slice';
import type { FavoritesSlice } from './slices/favorites.slice';
import type { MarketSlice } from './slices/market.slice';
import type { RootSlice } from './slices/root.slice';
import type { SessionSlice } from './slices/session.slice';
import type { SettingsSlice } from './slices/settings.slice';
import type { UiSlice } from './slices/ui.slice';
import type { WatchlistSlice } from './slices/watchlist.slice';

// Estado global = intersección (`&`) de todos los slices.
// Al añadir un slice nuevo, impórtalo y añádelo aquí con `&`.
export type RootState = CounterSlice &
  RootSlice &
  SessionSlice &
  MarketSlice &
  WatchlistSlice &
  FavoritesSlice &
  AlertsSlice &
  UiSlice &
  SettingsSlice;
