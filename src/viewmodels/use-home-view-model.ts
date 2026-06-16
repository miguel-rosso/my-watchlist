import { useCounterActions, useCounterValue } from '@/state/hooks/use-counter';

export function useHomeViewModel() {
  const counter = useCounterValue();
  const { increment, decrement, reset } = useCounterActions();

  return {
    counter,
    increment,
    decrement,
    reset,
  };
}
