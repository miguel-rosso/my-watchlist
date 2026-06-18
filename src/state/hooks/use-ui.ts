import { useStore } from '../store';

// Atomic hooks for the `ui` slice: tiny selectors `(s) => s.something` so a component re-renders ONLY when
// the value it picks changes. One per data value + one for the actions object (stable). Components use these,
// never useStore directly (full explanation in use-watchlist.ts).
export const usePeekId = () => useStore((s) => s.ui.peekId);
export const useAlertSheet = () => useStore((s) => s.ui.alertSheet);
export const useRange = () => useStore((s) => s.ui.range);
export const useChartType = () => useStore((s) => s.ui.chartType);
export const useSearchView = () => useStore((s) => s.ui.searchView);
export const useCat = () => useStore((s) => s.ui.cat);
export const useQuery = () => useStore((s) => s.ui.query);
export const useToast = () => useStore((s) => s.ui.toast);
export const useUiActions = () => useStore((s) => s.uiActions);
