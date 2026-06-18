/**
 * Live market data from CoinGecko (free demo tier) — the production MarketApi implementation. dto -> domain
 * mapping lives here (only this layer touches *DTO types). The test/offline double is createMockApi in
 * src/test-utils/mock-market-api.ts. Base: https://api.coingecko.com/api/v3 ; demo key sent via the
 * 'x-cg-demo-api-key' header when provided.
 */
import type { CoinDetailDTO } from '@/models/dto/coin-detail.dto';
import type { CoinMarketDTO } from '@/models/dto/coin-market.dto';
import type { CoinOhlcDTO } from '@/models/dto/coin-ohlc.dto';
import type { CoinSearchDTO } from '@/models/dto/coin-search.dto';
import { RANGE_DAYS, type CryptoCategory, type Instrument, type OhlcBar, type Range } from '@/models/domain/instrument';
import { decimalsFor } from '@/utils/format';
import { devLog } from '@/utils/dev-log';
import { RateLimitError } from '../market-api';
import type { CoinDetail, HistorySeries, MarketApi, SearchResult } from '../market-api';

const BASE = 'https://api.coingecko.com/api/v3';

/** Background poll interval for the live CoinGecko api. The test double (mock-market-api) ticks at 5s. */
export const POLL_MS = 30_000;

// Map our DOMAIN category keys to CoinGecko's /coins/markets?category= slugs. This vocabulary is
// CoinGecko-specific and stays confined to this adapter; the slice passes the domain key, getMarkets
// translates it here. Verify slugs against /coins/categories/list (see task brief).
export const CATEGORY_SLUGS: Record<string, string> = {
  layer1: 'layer-1',
  defi: 'decentralized-finance-defi',
  stablecoin: 'stablecoins',
  meme: 'meme-token',
  exchange: 'centralized-exchange-token-cex',
};

/** GET helper: builds the demo-key header, throws on !ok so the slice can flip conn/status to the error UX. */
async function cgFetch<T>(path: string, apiKey?: string): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (apiKey) headers['x-cg-demo-api-key'] = apiKey;
  const url = `${BASE}${path}`;
  devLog?.net('→ GET ' + url);
  const res = await fetch(url, { headers });
  if (!res.ok) {
    devLog?.net('← ' + res.status + ' ' + url);
    if (res.status === 429) {
      const ra = Number(res.headers.get('retry-after'));
      throw new RateLimitError(Number.isFinite(ra) && ra > 0 ? ra * 1000 : undefined);
    }
    throw new Error(`CoinGecko ${res.status}`);
  }
  devLog?.net('← ' + res.status + ' ' + url);
  return res.json() as Promise<T>;
}

/**
 * DEV-only: describe a timestamp series so you can SEE the real granularity CoinGecko returned.
 * Reports point count, first→last date, and the median gap between points (≈5m / 1h / 1d reveals
 * intraday vs hourly vs daily auto-granularity — the API picks it from the `days` param, we don't fake it).
 */
function describeSeries(label: string, timestamps: number[]): void {
  if (!timestamps.length) {
    devLog?.net(`${label}: 0 pts (empty)`);
    return;
  }
  const first = timestamps[0];
  const last = timestamps[timestamps.length - 1];
  const gaps = timestamps.slice(1).map((t, i) => t - timestamps[i]).sort((a, b) => a - b);
  const medGap = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
  const fmtGap = medGap >= 86400000 ? `${(medGap / 86400000).toFixed(1)}d`
    : medGap >= 3600000 ? `${(medGap / 3600000).toFixed(1)}h`
    : `${Math.round(medGap / 60000)}m`;
  devLog?.net(
    `${label}: ${timestamps.length} pts · ${new Date(first).toISOString().slice(0, 16)} → ` +
    `${new Date(last).toISOString().slice(0, 16)} · ~${fmtGap}/pt`,
  );
}

/** Downsample a long series to n evenly-spaced points (last point always the latest). */
export function sampleSpark(prices: number[], n = 24): number[] {
  if (prices.length <= n) return prices;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = prices[Math.round((i / (n - 1)) * (prices.length - 1))];
  return out;
}

/** CoinGecko range -> /market_chart & /ohlc `days` param (reads the shared RANGE_DAYS map). */
export function rangeToDays(range: Range): number {
  return RANGE_DAYS[range];
}

/** /coins/{id}/ohlc rows [t,o,h,l,c] -> OhlcBar[]. */
export function mapOhlc(rows: number[][]): OhlcBar[] {
  return rows.map(([t, o, h, l, c]) => ({ t, o, h, l, c }));
}

/** /market_chart prices + total_volumes ([t,value][]) -> closes/volumes + the real per-point timestamps. */
export function mapHistory(prices: number[][], total_volumes: number[][]): HistorySeries {
  return { closes: prices.map((p) => p[1]), volumes: total_volumes.map((v) => v[1]), times: prices.map((p) => p[0]) };
}

/** Strip HTML tags, collapse whitespace, trim, and truncate the /coins/{id} description to ~280 chars. */
export function cleanDescription(html: string): string {
  const text = html
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 280 ? `${text.slice(0, 280).trimEnd()}…` : text;
}

// Human-readable categories[] from /coins/{id} -> our union, in priority order (first match wins).
const CATEGORY_MATCHERS: [CryptoCategory, RegExp][] = [
  ['stablecoin', /stablecoin/i],
  ['meme', /meme/i],
  ['exchange', /\bcex\b.*token|exchange.*token/i],
  ['defi', /defi|decentralized finance/i],
  ['layer1', /layer 1|smart contract platform|layer-1/i],
];

/** Pick a single CryptoCategory from the coin's category labels; 'other' when none match. */
export function categoryFromSlugs(slugs: string[]): CryptoCategory {
  for (const [cat, re] of CATEGORY_MATCHERS) {
    if (slugs.some((s) => re.test(s))) return cat;
  }
  return 'other';
}

/** One /coins/markets row -> domain Instrument. category defaults to 'other' (filled by getDetail later). */
export function mapMarket(dto: CoinMarketDTO): Instrument {
  const price = dto.current_price ?? 0;
  const chg24h = dto.price_change_percentage_24h ?? 0;
  const spark = dto.sparkline_in_7d ? sampleSpark(dto.sparkline_in_7d.price, 24) : [];
  // Reconstruct the 24h reference price. Guard chg24h <= -100 (denom 0 / negative → Infinity/NaN downstream).
  const denom = 1 + chg24h / 100;
  return {
    id: dto.id,
    name: dto.name,
    symbol: `${dto.symbol.toUpperCase()}/USD`,
    category: 'other',
    price,
    base: denom > 0 ? price / denom : price,
    dp: decimalsFor(price),
    spark,
    marketCap: dto.market_cap ?? 0,
    marketCapRank: dto.market_cap_rank ?? 0,
    volume24h: dto.total_volume ?? 0,
    high24h: dto.high_24h ?? 0,
    low24h: dto.low_24h ?? 0,
    ath: dto.ath ?? 0,
    athChangePct: dto.ath_change_percentage ?? 0,
    circulatingSupply: dto.circulating_supply ?? 0,
    logoUrl: dto.image,
  };
}

export function createCoinGeckoApi(apiKey?: string): MarketApi {
  return {
    async getMarkets({ ids, category, perPage = 50, sparkline = true }) {
      // A passed-but-empty ids array means "nothing to load" — never fall through to the top-N branch.
      if (ids && ids.length === 0) return [];
      const q = new URLSearchParams({
        vs_currency: 'usd',
        order: 'market_cap_desc',
        sparkline: sparkline ? 'true' : 'false',
        price_change_percentage: '24h',
      })
      if (ids?.length) {
        q.set('ids', ids.join(','));
        q.set('per_page', String(ids.length));
      } else if (category) {
        // `category` is a domain key ('layer1'|'defi'|...); translate to CoinGecko's slug here.
        q.set('category', CATEGORY_SLUGS[category] ?? category);
        q.set('per_page', String(perPage));
      } else {
        q.set('per_page', String(perPage));
      }
      const rows = await cgFetch<CoinMarketDTO[]>(`/coins/markets?${q}`, apiKey);
      // Row sparkline is CoinGecko's real 7d price array (sampled to 24 pts in mapMarket for the mini chart).
      if (sparkline && rows[0]?.sparkline_in_7d) {
        devLog?.net(`markets: ${rows.length} coins · row spark = ${rows[0].sparkline_in_7d.price.length} real 7d pts`);
      }
      return rows.map(mapMarket);
    },

    async search(query) {
      const data = await cgFetch<CoinSearchDTO>(`/search?query=${encodeURIComponent(query)}`, apiKey);
      return data.coins.map(
        (c): SearchResult => ({
          id: c.id,
          name: c.name,
          symbol: c.symbol.toUpperCase(),
          rank: c.market_cap_rank,
          thumb: c.thumb,
        }),
      );
    },

    async getCandles(id, range) {
      const rows = await cgFetch<CoinOhlcDTO>(
        `/coins/${id}/ohlc?vs_currency=usd&days=${rangeToDays(range)}`,
        apiKey,
      );
      describeSeries(`candles ${id} ${range}`, rows.map((r) => r[0]));
      return mapOhlc(rows);
    },

    async getHistory(id, range) {
      const data = await cgFetch<{ prices: number[][]; total_volumes: number[][] }>(
        `/coins/${id}/market_chart?vs_currency=usd&days=${rangeToDays(range)}`,
        apiKey,
      );
      describeSeries(`history ${id} ${range}`, data.prices.map((p) => p[0]));
      return mapHistory(data.prices, data.total_volumes);
    },

    async getDetail(id) {
      const d = await cgFetch<CoinDetailDTO>(
        `/coins/${id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`,
        apiKey,
      );
      return {
        description: cleanDescription(d.description?.en ?? ''),
        category: categoryFromSlugs(d.categories ?? []),
      } satisfies CoinDetail;
    },

    subscribe(onTick) {
      const t = setInterval(onTick, POLL_MS);
      return () => clearInterval(t);
    },
  };
}
