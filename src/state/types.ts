import type { AlertsSlice } from './slices/alerts.slice';
import type { FavoritesSlice } from './slices/favorites.slice';
import type { MarketSlice } from './slices/market.slice';
import type { RootSlice } from './slices/root.slice';
import type { SessionSlice } from './slices/session.slice';
import type { SettingsSlice } from './slices/settings.slice';
import type { UiSlice } from './slices/ui.slice';
import type { WatchlistSlice } from './slices/watchlist.slice';

// RootState is the type of EVERYTHING the store holds: the intersection (`&`) of all slices glued together,
// so it has every slice's data + actions. This is the `s` you see in every selector `(s) => s.something`.
// When adding a slice, import it and add it here with `&`.
export type RootState = RootSlice &
  SessionSlice &
  MarketSlice &
  WatchlistSlice &
  FavoritesSlice &
  AlertsSlice &
  UiSlice &
  SettingsSlice;
