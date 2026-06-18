import { useStore } from '../store';

// Atomic hooks for the `alerts` slice: tiny selectors `(s) => s.something` so a component re-renders ONLY
// when the value it picks changes. One per data value + one for the actions object (stable). Components use
// these, never useStore directly (full explanation in use-watchlist.ts).
export const useAlerts = () => useStore((s) => s.alerts.items);
export const useAlertsActions = () => useStore((s) => s.alertsActions);

/** The alert for an instrument (or undefined). */
export const useAlertFor = (id: string | null | undefined) =>
  useStore((s) => (id ? s.alerts.items.find((a) => a.id === id) : undefined));
