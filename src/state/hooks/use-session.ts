import { useStore } from '../store';

// Hooks atómicos del slice `session`. Cada componente/ViewModel se suscribe sólo
// al primitivo que consume; las acciones son un objeto estable.
export const useScreen = () => useStore((s) => s.session.screen);
export const useHydrated = () => useStore((s) => s.session.hydrated);
export const useSessionActions = () => useStore((s) => s.sessionActions);
