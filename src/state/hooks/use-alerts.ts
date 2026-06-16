import { useStore } from '../store';

// Hooks atómicos del slice `alerts`.
export const useAlerts = () => useStore((s) => s.alerts.items);
export const useAlertsActions = () => useStore((s) => s.alertsActions);

/** La alerta de un instrumento (o undefined). */
export const useAlertFor = (id: string | null | undefined) =>
  useStore((s) => (id ? s.alerts.items.find((a) => a.id === id) : undefined));
