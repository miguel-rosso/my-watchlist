import { counterInitialState } from '@/state/slices/counter.slice';
import { useStore } from '@/state/store';
import { useHomeViewModel } from '@/viewmodels/use-home-view-model';
import { act, renderHook } from '@testing-library/react-native';

// Capa: ViewModel — el corazón del MVVM. Se testea la lógica que consumirá la
// View, SIN pintar UI. La View confía en este contrato (counter + acciones).
describe('useHomeViewModel', () => {
  beforeEach(() => {
    useStore.setState(counterInitialState);
  });

  it('expone el counter inicial y las acciones cableadas al store', () => {
    const { result } = renderHook(() => useHomeViewModel());

    expect(result.current.counter).toBe(0);
    expect(typeof result.current.increment).toBe('function');
    expect(typeof result.current.decrement).toBe('function');
    expect(typeof result.current.reset).toBe('function');
  });

  it('increment / decrement / reset mueven el counter expuesto', () => {
    const { result } = renderHook(() => useHomeViewModel());

    // Cuerpo de BLOQUE en act (no arrow concisa): `act(() => store.action())`
    // devolvería el retorno de la acción; con middleware de Zustand puede ser
    // "thenable" y React entra en modo act async sin await → el update no se
    // vuelca y la aserción ve el valor viejo. El bloque devuelve undefined → sync.
    act(() => {
      result.current.increment();
    });
    expect(result.current.counter).toBe(1);

    act(() => {
      result.current.decrement();
      result.current.decrement();
    });
    expect(result.current.counter).toBe(-1);

    act(() => {
      result.current.reset();
    });
    expect(result.current.counter).toBe(0);
  });
});
