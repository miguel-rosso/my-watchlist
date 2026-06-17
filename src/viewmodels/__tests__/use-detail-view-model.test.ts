import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createMockApi } from '@/services/market/market-api';
import type { CryptoCategory } from '@/models/domain/instrument';
import { __setMarketApi, marketInitialState } from '@/state/slices/market.slice';
import { useStore } from '@/state/store';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useDetailViewModel } from '@/viewmodels/use-detail-view-model';

// Layer: ViewModel. renderHook of the VM; a mock MarketApi backs loadDetail. The store is the
// global singleton so we reset market + ui in beforeEach.
describe('useDetailViewModel', () => {
  const bitcoinFixture = {
    id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1' as CryptoCategory,
    price: 100, base: 100, dp: 2, spark: [1, 2], marketCap: 1, marketCapRank: 1,
    volume24h: 1, high24h: 1, low24h: 1, ath: 1, athChangePct: -1,
    circulatingSupply: 1, logoUrl: 'x',
  };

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
          instruments: [bitcoinFixture],
        },
      });
    });
    const { result } = renderHook(() => useDetailViewModel('bitcoin'));
    expect(result.current.loading).toBe(true);
    expect(result.current.openLabel).toBe(result.current.t.market24);
    expect(result.current.categoryLabel).toBe(result.current.t.catLayer1);
    expect(result.current.about).toBe(result.current.t.aboutLayer1);
  });

  it('loads detail (history) for the active range on mount', async () => {
    act(() => {
      useStore.setState({
        market: {
          ...useStore.getState().market,
          instruments: [bitcoinFixture],
        },
      });
    });
    const { result } = renderHook(() => useDetailViewModel('bitcoin'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.series)).toBe(true);
    expect(result.current.series!.length).toBeGreaterThan(0);
    expect(result.current.stats.length).toBeGreaterThan(0);
    expect(result.current.stats.some((r) => r.l === result.current.t.marketCap)).toBe(true);
  });
});
