import type { StateCreator } from 'zustand';

import type { PriceAlert } from '@/models/domain/alert';
import { nameOf } from '@/state/selectors/instrument-name';
import type { RootState } from '../types';

// Price alerts: one optional target price per instrument.
// This slice = DATA (`alerts`) + ACTIONS (`alertsActions`). Inside an action, set() writes, get() reads.
// Same shape as every slice (full walkthrough in session.slice.ts).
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
