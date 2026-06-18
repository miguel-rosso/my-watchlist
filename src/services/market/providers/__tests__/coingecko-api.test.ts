import { decimalsFor } from '@/utils/format';
import {
  categoryFromSlugs,
  cleanDescription,
  createCoinGeckoApi,
  CATEGORY_SLUGS,
  mapHistory,
  mapMarket,
  mapOhlc,
  POLL_MS,
  rangeToDays,
  sampleSpark,
} from '@/services/market/providers/coingecko-api';
import type { CoinMarketDTO } from '@/models/dto/coin-market.dto';

const btcDto: CoinMarketDTO = {
  id: 'bitcoin',
  symbol: 'btc',
  name: 'Bitcoin',
  image: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png',
  current_price: 67234.18,
  market_cap: 1_330_000_000_000,
  market_cap_rank: 1,
  total_volume: 42_000_000_000,
  high_24h: 68000,
  low_24h: 66000,
  price_change_percentage_24h: 2.41,
  circulating_supply: 19_700_000,
  ath: 73750,
  ath_change_percentage: -8.83,
  sparkline_in_7d: { price: Array.from({ length: 168 }, (_, i) => 60000 + i) },
};

describe('coingecko-api mappers', () => {
  it('mapMarket fills domain fields, derives base from pct and dp from decimalsFor', () => {
    const x = mapMarket(btcDto);
    expect(x.id).toBe('bitcoin');
    expect(x.symbol).toBe('BTC/USD');
    expect(x.name).toBe('Bitcoin');
    expect(x.category).toBe('other'); // no categories on /markets row -> fallback
    expect(x.price).toBe(67234.18);
    expect(x.base).toBeCloseTo(67234.18 / (1 + 2.41 / 100));
    expect(x.dp).toBe(decimalsFor(67234.18));
    expect(x.spark).toHaveLength(24);
    expect(x.marketCapRank).toBe(1);
    expect(x.ath).toBe(73750);
    expect(x.athChangePct).toBe(-8.83);
    expect(x.logoUrl).toBe(btcDto.image);
  });

  it('mapMarket coerces nullable high/low/rank/pct to safe numbers', () => {
    const x = mapMarket({
      ...btcDto,
      market_cap_rank: null,
      high_24h: null,
      low_24h: null,
      price_change_percentage_24h: null,
      sparkline_in_7d: undefined,
    });
    expect(x.marketCapRank).toBe(0);
    expect(x.high24h).toBe(0);
    expect(x.low24h).toBe(0);
    expect(x.base).toBe(x.price); // pct null -> base == price
    expect(x.spark).toEqual([]); // no sparkline -> empty series
  });

  it('mapMarket coalesces null price/marketCap/volume/supply to 0 with no NaN', () => {
    const x = mapMarket({
      ...btcDto,
      current_price: null as unknown as number,
      market_cap: null as unknown as number,
      total_volume: null as unknown as number,
      circulating_supply: null as unknown as number,
      sparkline_in_7d: undefined,
    });
    expect(x.price).toBe(0);
    expect(x.base).toBe(0);
    expect(Number.isFinite(x.dp)).toBe(true);
    expect(x.marketCap).toBe(0);
    expect(x.volume24h).toBe(0);
    expect(x.circulatingSupply).toBe(0);
    expect(x.spark).toEqual([]);
    // Confirm no NaN anywhere in the mapped object
    for (const [, v] of Object.entries(x)) {
      if (typeof v === 'number') expect(Number.isNaN(v)).toBe(false);
    }
  });

  it('sampleSpark downsamples to n evenly-spaced points', () => {
    const prices = Array.from({ length: 168 }, (_, i) => i);
    const s = sampleSpark(prices, 24);
    expect(s).toHaveLength(24);
    expect(s[0]).toBe(0);
    expect(s[s.length - 1]).toBe(167); // last sample is the last price
  });

  it('sampleSpark returns the input when shorter than n', () => {
    expect(sampleSpark([1, 2, 3], 24)).toEqual([1, 2, 3]);
  });

  it('rangeToDays maps each range', () => {
    expect(rangeToDays('1D')).toBe(1);
    expect(rangeToDays('1W')).toBe(7);
    expect(rangeToDays('1M')).toBe(30);
    expect(rangeToDays('1Y')).toBe(365);
  });

  it('mapOhlc maps [t,o,h,l,c] tuples to OhlcBar', () => {
    const bars = mapOhlc([
      [1700000000000, 100, 110, 95, 105],
      [1700003600000, 105, 120, 104, 118],
    ]);
    expect(bars).toEqual([
      { t: 1700000000000, o: 100, h: 110, l: 95, c: 105 },
      { t: 1700003600000, o: 105, h: 120, l: 104, c: 118 },
    ]);
  });

  it('mapHistory pulls the value column from prices + total_volumes', () => {
    const h = mapHistory(
      [
        [1700000000000, 100],
        [1700003600000, 110],
      ],
      [
        [1700000000000, 5000],
        [1700003600000, 6000],
      ],
    );
    expect(h.closes).toEqual([100, 110]);
    expect(h.volumes).toEqual([5000, 6000]);
    // Real per-point timestamps preserved from the prices' t column (drives the scrub date label).
    expect(h.times).toEqual([1700000000000, 1700003600000]);
  });

  it('categoryFromSlugs picks by priority over the slug set', () => {
    // stablecoin beats layer1 when both present (priority order)
    expect(categoryFromSlugs(['Stablecoins', 'Layer 1 (L1)'])).toBe('stablecoin');
    expect(categoryFromSlugs(['Meme'])).toBe('meme');
    expect(categoryFromSlugs(['Decentralized Finance (DeFi)'])).toBe('defi');
    expect(categoryFromSlugs(['Centralized Exchange (CEX) Token'])).toBe('exchange');
    expect(categoryFromSlugs(['Smart Contract Platform'])).toBe('layer1');
    expect(categoryFromSlugs(['Something Unknown'])).toBe('other');
    expect(categoryFromSlugs([])).toBe('other');
  });

  it('cleanDescription strips HTML and returns a non-empty string', () => {
    const out = cleanDescription('<a href="x">Bitcoin</a> is <b>digital</b> gold.');
    expect(out).not.toContain('<');
    expect(out.length).toBeGreaterThan(0);
  });
});

describe('coingecko-api subscribe', () => {
  it('POLL_MS is 30000 and subscribe schedules at that interval', () => {
    jest.useFakeTimers();
    expect(POLL_MS).toBe(30_000);

    const onTick = jest.fn();
    const api = createCoinGeckoApi();
    const unsub = api.subscribe(onTick);

    jest.advanceTimersByTime(29_999);
    expect(onTick).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(onTick).toHaveBeenCalledTimes(1);

    unsub();
    jest.useRealTimers();
  });
});

describe('coingecko-api fetching', () => {
  const okJson = (body: unknown) =>
    Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response);

  afterEach(() => jest.restoreAllMocks());

  it('getMarkets({ids}) calls /coins/markets with ids and sparkline and maps rows', async () => {
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => okJson([btcDto]));
    const api = createCoinGeckoApi('demo-key');
    const out = await api.getMarkets({ ids: ['bitcoin'] });
    const url = (fetchSpy.mock.calls[0][0] as string);
    expect(url).toContain('/coins/markets');
    expect(url).toContain('ids=bitcoin');
    expect(url).toContain('sparkline=true');
    expect(out[0].symbol).toBe('BTC/USD');
    // demo key header is sent
    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['x-cg-demo-api-key']).toBe('demo-key');
  });

  it('getMarkets({category}) translates the domain key to the CoinGecko slug', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(() => okJson([btcDto]));
    const api = createCoinGeckoApi();
    await api.getMarkets({ category: 'defi' });
    const url = fetchSpy.mock.calls[0][0] as string;
    expect(url).toContain('category=decentralized-finance-defi');
    expect(url).not.toContain('category=defi&');
  });

  it('getCandles maps the ohlc rows to OhlcBar', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      okJson([[1700000000000, 100, 110, 95, 105]]),
    );
    const api = createCoinGeckoApi();
    const bars = await api.getCandles('bitcoin', '1W');
    expect(bars).toEqual([{ t: 1700000000000, o: 100, h: 110, l: 95, c: 105 }]);
  });

  it('getHistory maps prices + total_volumes', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      okJson({ prices: [[1, 100]], total_volumes: [[1, 5000]] }),
    );
    const api = createCoinGeckoApi();
    const h = await api.getHistory('bitcoin', '1M');
    expect(h.closes).toEqual([100]);
    expect(h.volumes).toEqual([5000]);
  });

  it('throws on a non-ok response (for the error UX)', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve({ ok: false, status: 429 } as Response),
    );
    const api = createCoinGeckoApi();
    await expect(api.getMarkets({ ids: ['bitcoin'] })).rejects.toThrow();
  });

  it('CATEGORY_SLUGS exposes the five browse categories', () => {
    expect(CATEGORY_SLUGS).toEqual({
      layer1: 'layer-1',
      defi: 'decentralized-finance-defi',
      stablecoin: 'stablecoins',
      meme: 'meme-token',
      exchange: 'centralized-exchange-token-cex',
    });
  });
});
