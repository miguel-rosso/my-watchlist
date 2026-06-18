import { useStore } from '../store';

// Atomic hook for the root (global) actions. Selecting the actions object is safe: it's a stable reference,
// so this never causes a re-render. Components use this, never useStore directly (see use-watchlist.ts).
export const useRootActions = () => useStore((s) => s.rootActions);
