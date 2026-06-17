import { useStore } from '../store';

// Atomic hooks for the `alerts` slice.
export const useAlerts = () => useStore((s) => s.alerts.items);
export const useAlertsActions = () => useStore((s) => s.alertsActions);

/** The alert for an instrument (or undefined). */
export const useAlertFor = (id: string | null | undefined) =>
  useStore((s) => (id ? s.alerts.items.find((a) => a.id === id) : undefined));
