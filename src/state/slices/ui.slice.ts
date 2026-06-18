import type { StateCreator } from 'zustand';

import { T, type Strings } from '@/i18n/strings';
import type { Range } from '@/models/domain/instrument';
import type { RootState } from '../types';

// Cross-cutting UI: overlays (peek / alert sheet), search filters, detail-chart settings and the global toast.
// All transient (not persisted). The active tab is owned by the router (Expo Router), not the store.
// This slice = DATA (`ui`) + ACTIONS (`uiActions`). Inside an action, set() writes, get() reads.
// Same shape as every slice (full walkthrough in session.slice.ts).
export type ChartType = 'line' | 'candle';
export type SearchView = 'list' | 'map';
export type Cat = 'all' | 'layer1' | 'defi' | 'stablecoin' | 'meme' | 'exchange';
export type ToastKind = 'add' | 'remove' | 'fav' | 'favoff' | 'alert' | 'faceid';

/** Toast already resolved to text. `title` is localized on trigger (titleKey + lang). */
export interface Toast {
  kind: ToastKind;
  title: string;
  sub: string;
}

export interface UiSlice {
  ui: {
    peekId: string | null;
    alertSheet: string | null;
    range: Range;
    chartType: ChartType;
    searchView: SearchView;
    cat: Cat;
    query: string;
    toast: Toast | null;
  };
  uiActions: {
    openPeek: (id: string) => void;
    closePeek: () => void;
    openAlertSheet: (id: string) => void;
    closeAlertSheet: () => void;
    setRange: (range: Range) => void;
    setChartType: (chartType: ChartType) => void;
    setSearchView: (searchView: SearchView) => void;
    setCat: (cat: Cat) => void;
    setQuery: (query: string) => void;
    showToast: (t: { kind: ToastKind; titleKey: keyof Strings; sub: string }) => void;
    hideToast: () => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  UiSlice
>;

export const uiInitialState: Pick<UiSlice, 'ui'> = {
  ui: {
    peekId: null,
    alertSheet: null,
    range: '1W',
    chartType: 'line',
    searchView: 'list',
    cat: 'all',
    query: '',
    toast: null,
  },
};

let toastTimer: ReturnType<typeof setTimeout> | null = null;

// Helper: most ui actions just merge a few fields into `ui`, so this wraps the repetitive set(...) spread.
const patch = (set: Parameters<SliceCreator>[0], part: Partial<UiSlice['ui']>, name: string) =>
  set((s) => ({ ui: { ...s.ui, ...part } }), false, name);

export const createUiSlice: SliceCreator = (set, get) => ({
  ...uiInitialState,
  uiActions: {
    openPeek: (id) => patch(set, { peekId: id }, 'ui/openPeek'),
    closePeek: () => patch(set, { peekId: null }, 'ui/closePeek'),
    openAlertSheet: (id) => patch(set, { alertSheet: id }, 'ui/openAlertSheet'),
    closeAlertSheet: () => patch(set, { alertSheet: null }, 'ui/closeAlertSheet'),
    setRange: (range) => patch(set, { range }, 'ui/setRange'),
    setChartType: (chartType) => patch(set, { chartType }, 'ui/setChartType'),
    setSearchView: (searchView) => patch(set, { searchView }, 'ui/setSearchView'),
    setCat: (cat) => patch(set, { cat }, 'ui/setCat'),
    setQuery: (query) => patch(set, { query }, 'ui/setQuery'),

    showToast({ kind, titleKey, sub }) {
      const title = T[get().settings.lang][titleKey];
      patch(set, { toast: { kind, title, sub } }, 'ui/showToast');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => patch(set, { toast: null }, 'ui/toastExpire'), 2100);
    },

    hideToast: () => patch(set, { toast: null }, 'ui/hideToast'),
  },
});
