import type { StateCreator } from 'zustand';

import type { RootState } from '../types';

// Sesión + ciclo de vida del shell. `screen` decide login vs app y SÍ se persiste
// (store.ts#partialize), así que la sesión sobrevive al reinicio; el logout desde
// Perfil la vuelve a `login`. `hydrated` lo activa el middleware persist al terminar
// de rehidratar AsyncStorage; el splash espera a que sea true.
export interface SessionSlice {
  session: {
    screen: 'login' | 'app';
    hydrated: boolean;
  };
  sessionActions: {
    login: () => void;
    signOut: () => void;
    setHydrated: () => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  SessionSlice
>;

export const sessionInitialState: Pick<SessionSlice, 'session'> = {
  session: { screen: 'login', hydrated: false },
};

export const createSessionSlice: SliceCreator = (set, get) => ({
  ...sessionInitialState,
  sessionActions: {
    login() {
      set((s) => ({ session: { ...s.session, screen: 'app' } }), false, 'session/login');
      get().marketActions.loadData();
    },
    signOut() {
      get().marketActions.stopFeed();
      set(
        (s) => ({
          session: { ...s.session, screen: 'login' },
          market: { ...s.market, status: 'idle', conn: 'live' },
          ui: { ...s.ui, peekId: null, alertSheet: null, toast: null },
        }),
        false,
        'session/signOut',
      );
    },
    setHydrated() {
      set((s) => ({ session: { ...s.session, hydrated: true } }), false, 'session/setHydrated');
    },
  },
});
