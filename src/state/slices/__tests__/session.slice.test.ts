import { marketInitialState } from '@/state/slices/market.slice';
import { sessionInitialState } from '@/state/slices/session.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useStore } from '@/state/store';

// Fake timers: login() arranca el feed (subscribe + reconexión con setTimeout) que
// de otro modo quedaría colgado entre tests.
describe('session.slice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({ ...sessionInitialState, ...marketInitialState, ...uiInitialState });
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('arranca en login y sin hidratar', () => {
    expect(useStore.getState().session).toEqual({ screen: 'login', hydrated: false });
  });

  it('login entra a la app y dispara la carga del feed', () => {
    useStore.getState().sessionActions.login();
    expect(useStore.getState().session.screen).toBe('app');
    expect(useStore.getState().market.status).toBe('loading');
  });

  it('signOut vuelve a login, detiene el feed y limpia los overlays transitorios', () => {
    const stopFeed = jest.spyOn(useStore.getState().marketActions, 'stopFeed');
    useStore.setState((s) => ({
      session: { ...s.session, screen: 'app' },
      ui: { ...s.ui, peekId: 'btc', alertSheet: 'btc', toast: { kind: 'add', title: 'x', sub: 'y' } },
    }));
    useStore.getState().sessionActions.signOut();
    const s = useStore.getState();
    expect(s.session.screen).toBe('login');
    expect(stopFeed).toHaveBeenCalledTimes(1); // libera timers/suscripción del feed
    expect(s.ui.peekId).toBeNull();
    expect(s.ui.alertSheet).toBeNull();
    expect(s.ui.toast).toBeNull();
    stopFeed.mockRestore();
  });

  it('setHydrated activa la bandera de rehidratación', () => {
    useStore.getState().sessionActions.setHydrated();
    expect(useStore.getState().session.hydrated).toBe(true);
  });
});
