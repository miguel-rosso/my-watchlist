import { counterInitialState } from '@/state/slices/counter.slice';
import { useStore } from '@/state/store';

// Capa: slice Zustand. Se testea a través del store real con `getState()`,
// que es como lo consume la app. El store es un singleton de módulo, así que
// reseteamos su estado entre tests para aislarlos.
describe('counter.slice', () => {
  beforeEach(() => {
    useStore.setState(counterInitialState);
  });

  it('arranca en 0', () => {
    expect(useStore.getState().counter.value).toBe(0);
  });

  it('increment suma 1', () => {
    useStore.getState().counterActions.increment();
    expect(useStore.getState().counter.value).toBe(1);
  });

  it('decrement resta 1', () => {
    useStore.getState().counterActions.decrement();
    expect(useStore.getState().counter.value).toBe(-1);
  });

  it('reset vuelve el slice a su initialState', () => {
    const { increment, reset } = useStore.getState().counterActions;
    increment();
    increment();
    reset();
    expect(useStore.getState().counter.value).toBe(0);
  });

  it('rootActions.resetAll resetea todos los slices', () => {
    useStore.getState().counterActions.increment();
    useStore.getState().rootActions.resetAll();
    expect(useStore.getState().counter.value).toBe(0);
  });
});
