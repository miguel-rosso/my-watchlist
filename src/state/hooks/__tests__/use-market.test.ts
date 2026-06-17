import { renderHook } from '@testing-library/react-native';
import { act } from 'react';

import type { SearchResult } from '@/services/market/market-api';
import {
  useBrowsing,
  useCategoryIds,
  useSearchResults,
  useSearching,
  useInstruments,
} from '@/state/hooks/use-market';
import { marketInitialState } from '@/state/slices/market.slice';
import { useStore } from '@/state/store';

// Layer: atomic hooks. renderHook + act over the real store singleton; reset in beforeEach.
describe('use-market hooks', () => {
  beforeEach(() => {
    useStore.setState({ ...marketInitialState });
  });

  it('useCategoryIds returns [] when absent and the stored ids when set', () => {
    const { result, rerender } = renderHook(() => useCategoryIds('all'));
    expect(result.current).toEqual([]);
    act(() => {
      useStore.setState((s) => ({ market: { ...s.market, categoryIds: { all: ['bitcoin', 'ethereum'] } } }));
    });
    rerender({});
    expect(result.current).toEqual(['bitcoin', 'ethereum']);
  });

  it('useSearchResults reflects the slice', () => {
    const { result, rerender } = renderHook(() => useSearchResults());
    expect(result.current).toEqual([]);
    const r: SearchResult = { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', rank: 1, thumb: '' };
    act(() => {
      useStore.setState((s) => ({ market: { ...s.market, searchResults: [r] } }));
    });
    rerender({});
    expect(result.current).toEqual([r]);
  });

  it('useSearching reflects the boolean flag', () => {
    const { result, rerender } = renderHook(() => useSearching());
    expect(result.current).toBe(false);
    act(() => {
      useStore.setState((s) => ({ market: { ...s.market, searching: true } }));
    });
    rerender({});
    expect(result.current).toBe(true);
  });

  it('useInstruments stays an empty array on init (regression on the new shape)', () => {
    const { result } = renderHook(() => useInstruments());
    expect(result.current).toEqual([]);
  });

  it('useBrowsing reflects the browsing flag', () => {
    const { result, rerender } = renderHook(() => useBrowsing());
    expect(result.current).toBe(false);
    act(() => {
      useStore.setState((s) => ({ market: { ...s.market, browsing: true } }));
    });
    rerender({});
    expect(result.current).toBe(true);
  });
});
