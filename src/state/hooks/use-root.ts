import { useStore } from '../store';

// Global store actions. Returning the whole object is safe: the actions are a stable reference.
export const useRootActions = () => useStore((s) => s.rootActions);
