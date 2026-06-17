import type { AlertsSlice } from './slices/alerts.slice';
import type { FavoritesSlice } from './slices/favorites.slice';
import type { MarketSlice } from './slices/market.slice';
import type { RootSlice } from './slices/root.slice';
import type { SessionSlice } from './slices/session.slice';
import type { SettingsSlice } from './slices/settings.slice';
import type { UiSlice } from './slices/ui.slice';
import type { WatchlistSlice } from './slices/watchlist.slice';

// Global state = intersection (`&`) of all slices.
// When adding a new slice, import it and add it here with `&`.
export type RootState = RootSlice &
  SessionSlice &
  MarketSlice &
  WatchlistSlice &
  FavoritesSlice &
  AlertsSlice &
  UiSlice &
  SettingsSlice;
