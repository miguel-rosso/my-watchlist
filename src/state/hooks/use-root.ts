import { useStore } from '../store';

// Global store actions. Returning the whole object is safe because the
// actions are stable (their reference does not change between renders).
export const useRootActions = () => useStore((s) => s.rootActions);
