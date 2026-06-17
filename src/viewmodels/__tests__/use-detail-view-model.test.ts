import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createMockApi } from '@/services/market/market-api';
import { __setMarketApi } from '@/state/slices/market.slice';
import { useStore } from '@/state/store';
import { marketInitialState } from '@/state/slices/market.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useDetailViewModel } from '@/viewmodels/use-detail-view-model';

// Layer: ViewModel. renderHook of the VM; a mock MarketApi backs loadDetail. The store is the
// global singleton so we reset market + ui in beforeEach.
describe('useDetailViewModel', () => {
  beforeEach(() => {
    __setMarketApi(createMockApi());
    useStore.setState({
      ...marketInitialState,
      ...uiInitialState,
      settings: { theme: 'dark', lang: 'en' },
    });
  });

  it('reports loading when the active range has no history yet', () => {
    act(() => {
      useStore.setState({
        market: {
          ...useStore.getState().market,
          instruments: [
            {
              id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1',
              price: 100, base: 100, dp: 2, spark: [1, 2], marketCap: 1, marketCapRank: 1,
              volume24h: 1, high24h: 1, low24h: 1, ath: 1, athChangePct: -1,
              circulatingSupply: 1, logoUrl: 'x',
            },
          ],
        },
      });
    });
    const { result } = renderHook(() => useDetailViewModel('bitcoin'));
    expect(result.current.loading).toBe(true);
    expect(result.current.openLabel).toBe(result.current.t.market24);
    expect(result.current.categoryLabel).toBe(result.current.t.catLayer1);
  });

  it('loads detail (history) for the active range on mount', async () => {
    act(() => {
      useStore.setState({
        market: {
          ...useStore.getState().market,
          instruments: [
            {
              id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1',
              price: 100, base: 100, dp: 2, spark: [1, 2], marketCap: 1, marketCapRank: 1,
              volume24h: 1, high24h: 1, low24h: 1, ath: 1, athChangePct: -1,
              circulatingSupply: 1, logoUrl: 'x',
            },
          ],
        },
      });
    });
    const { result } = renderHook(() => useDetailViewModel('bitcoin'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.series)).toBe(true);
    expect(result.current.series!.length).toBeGreaterThan(0);
  });
});
