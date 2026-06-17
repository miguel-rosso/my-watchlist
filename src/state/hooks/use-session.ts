import { useStore } from '../store';

// Atomic hooks for the `session` slice. Each component/ViewModel subscribes only
// to the primitive it consumes; the actions are a stable object.
export const useScreen = () => useStore((s) => s.session.screen);
export const useHydrated = () => useStore((s) => s.session.hydrated);
export const useSessionActions = () => useStore((s) => s.sessionActions);
