import { __setMarketApi, marketInitialState } from '@/state/slices/market.slice';
import { sessionInitialState } from '@/state/slices/session.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useStore } from '@/state/store';
import { createMockApi } from '@/test-utils/mock-market-api';

// Fake timers: login() starts the feed (subscribe + reconnect via setTimeout) that
// would otherwise stay pending between tests.
describe('session.slice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({ ...sessionInitialState, ...marketInitialState, ...uiInitialState });
    // login() → loadData() now requires a real key (no mock fallback); inject the test double.
    __setMarketApi(createMockApi());
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('starts at login and not hydrated', () => {
    expect(useStore.getState().session).toEqual({ screen: 'login', hydrated: false });
  });

  it('login enters the app and triggers the feed load', () => {
    useStore.getState().sessionActions.login();
    expect(useStore.getState().session.screen).toBe('app');
    expect(useStore.getState().market.status).toBe('loading');
  });

  it('signOut returns to login, stops the feed and clears transient overlays', () => {
    const stopFeed = jest.spyOn(useStore.getState().marketActions, 'stopFeed');
    useStore.setState((s) => ({
      session: { ...s.session, screen: 'app' },
      ui: { ...s.ui, peekId: 'btc', alertSheet: 'btc', toast: { kind: 'add', title: 'x', sub: 'y' } },
    }));
    useStore.getState().sessionActions.signOut();
    const s = useStore.getState();
    expect(s.session.screen).toBe('login');
    expect(stopFeed).toHaveBeenCalledTimes(1); // releases feed timers/subscription
    expect(s.ui.peekId).toBeNull();
    expect(s.ui.alertSheet).toBeNull();
    expect(s.ui.toast).toBeNull();
    stopFeed.mockRestore();
  });

  it('setHydrated sets the rehydration flag', () => {
    useStore.getState().sessionActions.setHydrated();
    expect(useStore.getState().session.hydrated).toBe(true);
  });
});
