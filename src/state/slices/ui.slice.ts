import type { StateCreator } from 'zustand';

import { T, type Strings } from '@/i18n/strings';
import type { Range } from '@/models/domain/instrument';
import type { RootState } from '../types';

// UI transversal: pestaña activa, overlays (detail/peek/alert sheet), filtros de
// búsqueda, ajustes del gráfico de detalle y el toast global. Todo lo no persistido
// salvo `tab`.
export type Tab = 'watchlist' | 'search' | 'favorites';
export type ChartType = 'line' | 'candle';
export type SearchView = 'list' | 'map';
export type Cat = 'all' | 'crypto' | 'stock' | 'forex';
export type ToastKind = 'add' | 'remove' | 'fav' | 'favoff' | 'alert';

/** Toast ya resuelto a texto. `title` se localiza al dispararse (titleKey + lang). */
export interface Toast {
  kind: ToastKind;
  title: string;
  sub: string;
}

export interface UiSlice {
  ui: {
    tab: Tab;
    detailId: string | null;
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
    setTab: (tab: Tab) => void;
    openDetail: (id: string) => void;
    closeDetail: () => void;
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
    tab: 'watchlist',
    detailId: null,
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

const patch = (set: Parameters<SliceCreator>[0], part: Partial<UiSlice['ui']>, name: string) =>
  set((s) => ({ ui: { ...s.ui, ...part } }), false, name);

export const createUiSlice: SliceCreator = (set, get) => ({
  ...uiInitialState,
  uiActions: {
    setTab: (tab) => patch(set, { tab, detailId: null }, 'ui/setTab'),
    openDetail: (id) => patch(set, { detailId: id, range: '1W' }, 'ui/openDetail'),
    closeDetail: () => patch(set, { detailId: null }, 'ui/closeDetail'),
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
