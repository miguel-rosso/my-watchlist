import type { StateCreator } from 'zustand';

import type { RootState } from '../types';

// Slice anatomy (every slice in state/slices follows this shape — read this one first):
//   1. interface XxxSlice — declares the two things this slice adds to the global state:
//        · `session`        → the DATA (plain values: screen, hydrated...).
//        · `sessionActions` → the FUNCTIONS that change that data (login, signOut...).
//      The project convention is to ALWAYS keep these two apart (`xxx` vs `xxxActions`). Why: in Zustand a
//      component subscribes via a selector, and re-renders whenever the selected value changes. Data changes
//      a lot; the actions object never does. By splitting them, a component that only needs an action (e.g.
//      a "Sign out" button) reads `sessionActions` once and NEVER re-renders, while a component showing data
//      re-renders only when that data moves. (If data + actions lived together, touching data would also
//      "change" the actions object and re-render the button for nothing.) Actions = methods that call set().
//   2. xxxInitialState     — starting values; also spread by root.slice#resetAll to wipe the slice.
//   3. createXxxSlice      — receives (set, get): `set(...)` writes state, `get()` reads it / calls other
//      slices. The 3rd arg to set ('session/login') is just a label shown in devtools.
//
// Session + shell lifecycle. `screen` decides login vs app and IS persisted (store.ts#partialize), so the
// session survives a restart; logout from Profile resets it to `login`. `hydrated` is flipped by the persist
// middleware once AsyncStorage finishes rehydrating; the splash waits until it's true.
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

// Type wiring for set/get: lists the same middlewares as store.ts, in the same order. Boilerplate per slice.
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
      // set with an updater fn: spread the old session, change only `screen`. Then trigger another slice.
      set((s) => ({ session: { ...s.session, screen: 'app' } }), false, 'session/login');
      get().marketActions.loadData();
    },
    signOut() {
      get().marketActions.stopFeed();
      // One set() can patch several slices at once (session + market + ui).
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
