import { useStore } from '../store';

// Hooks atómicos del slice `ui`.
export const useTab = () => useStore((s) => s.ui.tab);
export const useDetailId = () => useStore((s) => s.ui.detailId);
export const usePeekId = () => useStore((s) => s.ui.peekId);
export const useAlertSheet = () => useStore((s) => s.ui.alertSheet);
export const useRange = () => useStore((s) => s.ui.range);
export const useChartType = () => useStore((s) => s.ui.chartType);
export const useSearchView = () => useStore((s) => s.ui.searchView);
export const useCat = () => useStore((s) => s.ui.cat);
export const useQuery = () => useStore((s) => s.ui.query);
export const useToast = () => useStore((s) => s.ui.toast);
export const useUiActions = () => useStore((s) => s.uiActions);
