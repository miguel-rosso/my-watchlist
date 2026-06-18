import { useStore } from '../store';

// Atomic hooks for the `session` slice — the consumer side of the data/actions split (see session.slice.ts).
// One hook per DATA primitive (re-renders only when that value changes) + one for the ACTIONS object
// (stable, so it never causes a re-render). Components import these, never useStore directly.
export const useScreen = () => useStore((s) => s.session.screen); // data
export const useHydrated = () => useStore((s) => s.session.hydrated); // data
export const useSessionActions = () => useStore((s) => s.sessionActions); // actions (stable)
