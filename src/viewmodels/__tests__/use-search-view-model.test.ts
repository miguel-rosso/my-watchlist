import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createMockApi } from '@/test-utils/mock-market-api';
import { __setMarketApi, marketInitialState } from '@/state/slices/market.slice';
import { useStore } from '@/state/store';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useSearchViewModel } from '@/viewmodels/use-search-view-model';

// Layer: ViewModel. renderHook of the VM; a mock MarketApi backs browse/search. Reset the global
// store (market + ui + the slices the VM reads) in beforeEach.
describe('useSearchViewModel', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    __setMarketApi(createMockApi());
    useStore.setState({
      ...marketInitialState,
      ...uiInitialState,
      watchlist: { ids: [], sort: 'change', sortDir: 'desc', seeded: true },
      settings: { theme: 'dark', lang: 'en' },
    });
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('changing the tab browses that category', async () => {
    const { result } = renderHook(() => useSearchViewModel());
    act(() => {
      result.current.setCat('layer1');
    });
    expect(useStore.getState().ui.cat).toBe('layer1');
    await waitFor(() => {
      expect((useStore.getState().market.categoryIds.layer1 ?? []).length).toBeGreaterThan(0);
    });
  });

  it('typing a query runs search and surfaces results', async () => {
    const { result } = renderHook(() => useSearchViewModel());
    act(() => {
      result.current.setQuery('bit');
    });
    await waitFor(() => {
      expect(result.current.isSearching).toBe(true);
      expect(useStore.getState().market.searchResults.length).toBeGreaterThan(0);
    });
  });

  it('addSearched delegates to the market action', async () => {
    const { result } = renderHook(() => useSearchViewModel());
    act(() => {
      result.current.addSearched('bitcoin');
    });
    await waitFor(() => {
      expect(useStore.getState().watchlist.ids).toContain('bitcoin');
    });
  });

  it('exposes browsing flag from the market slice', () => {
    useStore.setState({ market: { ...marketInitialState.market, browsing: true } });
    const { result } = renderHook(() => useSearchViewModel());
    expect(result.current.browsing).toBe(true);
  });
});
