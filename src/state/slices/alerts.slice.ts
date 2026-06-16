import type { StateCreator } from 'zustand';

import type { RootState } from '../types';

// Alertas de precio por instrumento. `price === null` = alerta sin umbral fijado.
export interface PriceAlert {
  id: string;
  price: number | null;
}

export interface AlertsSlice {
  alerts: {
    items: PriceAlert[];
  };
  alertsActions: {
    setAlert: (id: string, price: number | null) => void;
    removeAlert: (id: string) => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  AlertsSlice
>;

export const alertsInitialState: Pick<AlertsSlice, 'alerts'> = {
  alerts: { items: [] },
};

const nameOf = (s: RootState, id: string) => s.market.instruments.find((x) => x.id === id)?.name ?? '';

export const createAlertsSlice: SliceCreator = (set, get) => ({
  ...alertsInitialState,
  alertsActions: {
    setAlert(id, price) {
      const nm = nameOf(get(), id);
      set(
        (s) => ({ alerts: { items: [{ id, price }, ...s.alerts.items.filter((a) => a.id !== id)] } }),
        false,
        'alerts/set',
      );
      get().uiActions.closeAlertSheet();
      get().uiActions.showToast({ kind: 'alert', titleKey: 'tAlertSet', sub: nm });
    },

    removeAlert(id) {
      const nm = nameOf(get(), id);
      set((s) => ({ alerts: { items: s.alerts.items.filter((a) => a.id !== id) } }), false, 'alerts/remove');
      get().uiActions.closeAlertSheet();
      get().uiActions.showToast({ kind: 'remove', titleKey: 'tAlertRemoved', sub: nm });
    },
  },
});
