import { counterInitialState } from '@/state/slices/counter.slice';
import { useCounterActions, useCounterValue } from '@/state/hooks/use-counter';
import { useStore } from '@/state/store';
import { act, renderHook } from '@testing-library/react-native';

// Capa: hooks atómicos. `renderHook` los monta en un componente real y deja ver
// la reactividad de la suscripción de Zustand.
describe('use-counter hooks', () => {
  beforeEach(() => {
    useStore.setState(counterInitialState);
  });

  it('useCounterValue devuelve el valor y reacciona a los cambios del store', () => {
    const { result } = renderHook(() => useCounterValue());
    expect(result.current).toBe(0);

    act(() => {
      useStore.getState().counterActions.increment();
    });
    expect(result.current).toBe(1);
  });

  it('useCounterActions devuelve una referencia ESTABLE entre renders', () => {
    // Esta estabilidad es la razón de separar acciones del estado: permite
    // suscripciones atómicas sin re-render (Zustand compara con ===).
    const { result, rerender } = renderHook(() => useCounterActions());
    const first = result.current;
    rerender({});
    expect(result.current).toBe(first);
  });
});
