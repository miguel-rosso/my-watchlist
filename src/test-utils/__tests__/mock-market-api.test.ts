import { createMockApi } from '@/test-utils/mock-market-api';

// Layer: test double. No RN environment. We assert the mock satisfies the FULL MarketApi
// surface, returns coherent fixture data, and drifts prices on tick (it backs the slice/VM tests).
describe('createMockApi', () => {
  const api = createMockApi();

  it('exposes every MarketApi method', () => {
    expect(typeof api.getMarkets).toBe('function');
    expect(typeof api.search).toBe('function');
    expect(typeof api.getCandles).toBe('function');
    expect(typeof api.getHistory).toBe('function');
    expect(typeof api.getDetail).toBe('function');
    expect(typeof api.subscribe).toBe('function');
  });

  it('getMarkets({ids}) returns the requested instruments with full fields', async () => {
    const list = await api.getMarkets({ ids: ['bitcoin', 'ethereum'] });
    expect(list.map((x) => x.id).sort()).toEqual(['bitcoin', 'ethereum']);
    const btc = list.find((x) => x.id === 'bitcoin')!;
    expect(btc.name).toBe('Bitcoin');
    expect(btc.symbol).toContain('/USD');
    expect(btc.price).toBeGreaterThan(0);
    expect(btc.base).toBeGreaterThan(0);
    expect(btc.spark).toHaveLength(24);
    expect(btc.dp).toBeGreaterThanOrEqual(2);
    expect(btc.category).toBe('layer1');
  });

  it('getMarkets({category}) and ({perPage}) both return a non-empty slice', async () => {
    expect((await api.getMarkets({ category: 'layer1' })).length).toBeGreaterThan(0);
    expect((await api.getMarkets({ perPage: 50 })).length).toBeGreaterThan(0);
  });

  it('search filters the fixture by name/symbol (case-insensitive)', async () => {
    const r = await api.search('bit');
    expect(r.some((x) => x.id === 'bitcoin')).toBe(true);
    expect(r[0]).toMatchObject({ id: expect.any(String), name: expect.any(String), symbol: expect.any(String) });
  });

  it('getCandles returns OHLC bars with h>=l for the range', async () => {
    const bars = await api.getCandles('bitcoin', '1W');
    expect(bars.length).toBeGreaterThan(0);
    bars.forEach((b) => {
      expect(b.h).toBeGreaterThanOrEqual(b.l);
      expect(typeof b.t).toBe('number');
    });
  });

  it('getHistory returns aligned closes + volumes', async () => {
    const h = await api.getHistory('bitcoin', '1M');
    expect(h.closes.length).toBeGreaterThan(0);
    expect(h.volumes).toHaveLength(h.closes.length);
  });

  it('getDetail returns description + category', async () => {
    const d = await api.getDetail('bitcoin');
    expect(typeof d.description).toBe('string');
    expect(d.description.length).toBeGreaterThan(0);
    expect(d.category).toBe('layer1');
  });

  it('subscribe ticks on a 5s timer and prices drift between getMarkets calls', async () => {
    jest.useFakeTimers();
    const onTick = jest.fn();
    const unsub = api.subscribe(onTick);
    const before = (await api.getMarkets({ ids: ['bitcoin'] }))[0].price;
    jest.advanceTimersByTime(5000);
    expect(onTick).toHaveBeenCalledTimes(1);
    const after = (await api.getMarkets({ ids: ['bitcoin'] }))[0].price;
    expect(Math.abs(after - before)).toBeGreaterThan(0); // drift applied on tick
    unsub();
    jest.advanceTimersByTime(5000);
    expect(onTick).toHaveBeenCalledTimes(1); // stopped
    jest.useRealTimers();
  });
});
