import type { StateCreator } from 'zustand';

import type { RootState } from '../types';

// Session + shell lifecycle. `screen` decides login vs app and IS persisted
// (store.ts#partialize), so the session survives a restart; logout from Profile
// resets it to `login`. `hydrated` is flipped by the persist middleware once
// AsyncStorage finishes rehydrating; the splash waits until it's true.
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
