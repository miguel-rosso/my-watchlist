/**
 * Market data layer — the seam to the backend. The interface is provider-agnostic; the live impl is
 * createCoinGeckoApi (coingecko-api.ts) and createMockApi is the test/offline impl. The mock keeps a
 * private price drift so subscribe() ticks move prices (the live path has NO synthetic drift).
 */
import { RANGE_DAYS, type CryptoCategory, type Instrument, type OhlcBar, type Range } from '@/models/domain/instrument';
import { CATEGORY_SLUGS } from './coingecko-api';
import { decimalsFor } from '@/utils/format';

// Inverse of the live CATEGORY_SLUGS (slug -> domain cat), derived so the two can't silently drift.
const SLUG_TO_CAT: Record<string, CryptoCategory> = Object.fromEntries(
  Object.entries(CATEGORY_SLUGS).map(([cat, slug]) => [slug, cat as CryptoCategory]),
);

export interface SearchResult {
  id: string;
  name: string;
  symbol: string;
  rank: number | null;
  thumb: string;
}

export interface HistorySeries {
  closes: number[];
  volumes: number[];
  /** Epoch-ms timestamp per close (parallel to `closes`) — CoinGecko's real market_chart x-values. */
  times: number[];
}

export interface CoinDetail {
  description: string;
  category: CryptoCategory;
}

export interface MarketApi {
  // ids=watchlist/hydrate; category=browse; neither + perPage = All (top by market cap).
  // sparkline defaults true; the price-only poll passes false to drop the heavy 7d array.
  getMarkets(opts: { ids?: string[]; category?: string; perPage?: number; sparkline?: boolean }): Promise<Instrument[]>;
  search(query: string): Promise<SearchResult[]>;
  getCandles(id: string, range: Range): Promise<OhlcBar[]>;
  getHistory(id: string, range: Range): Promise<HistorySeries>;
  getDetail(id: string): Promise<CoinDetail>;
  subscribe(onTick: () => void): () => void; // provider-driven tick (live POLL_MS=30s, mock 5s)
}

// Minimal built-in fixture for tests/offline. Enough breadth to cover ids/category/search/All browse.
interface Seed {
  id: string;
  name: string;
  sym: string; // base ticker, '/USD' appended for display
  cat: CryptoCategory;
  price: number;
  chg24h: number;
  cap: number;
  rank: number;
}

const SEED: Seed[] = [
  { id: 'bitcoin', name: 'Bitcoin', sym: 'BTC', cat: 'layer1', price: 67000, chg24h: 1.8, cap: 1.3e12, rank: 1 },
  { id: 'ethereum', name: 'Ethereum', sym: 'ETH', cat: 'layer1', price: 3500, chg24h: -0.9, cap: 4.2e11, rank: 2 },
  { id: 'tether', name: 'Tether', sym: 'USDT', cat: 'stablecoin', price: 1.0, chg24h: 0.01, cap: 1.1e11, rank: 3 },
  { id: 'solana', name: 'Solana', sym: 'SOL', cat: 'layer1', price: 150, chg24h: 3.2, cap: 7e10, rank: 5 },
  { id: 'binancecoin', name: 'BNB', sym: 'BNB', cat: 'exchange', price: 600, chg24h: 0.4, cap: 9e10, rank: 4 },
  { id: 'uniswap', name: 'Uniswap', sym: 'UNI', cat: 'defi', price: 9.5, chg24h: -2.1, cap: 6e9, rank: 20 },
  { id: 'aave', name: 'Aave', sym: 'AAVE', cat: 'defi', price: 95, chg24h: 1.1, cap: 1.4e9, rank: 45 },
  { id: 'dogecoin', name: 'Dogecoin', sym: 'DOGE', cat: 'meme', price: 0.12, chg24h: 5.6, cap: 1.7e10, rank: 8 },
  { id: 'shiba-inu', name: 'Shiba Inu', sym: 'SHIB', cat: 'meme', price: 0.000018, chg24h: -3.4, cap: 1e10, rank: 12 },
  { id: 'usd-coin', name: 'USD Coin', sym: 'USDC', cat: 'stablecoin', price: 1.0, chg24h: -0.02, cap: 3.3e10, rank: 6 },
  { id: 'cardano', name: 'Cardano', sym: 'ADA', cat: 'layer1', price: 0.45, chg24h: 2.3, cap: 1.6e10, rank: 9 },
  { id: 'ripple', name: 'XRP', sym: 'XRP', cat: 'other', price: 0.52, chg24h: 0.7, cap: 2.9e10, rank: 7 },
];

const DESC: Record<string, string> = {
  bitcoin: 'Bitcoin is the first decentralized digital currency, a peer-to-peer electronic cash system.',
  ethereum: 'Ethereum is a decentralized platform for smart contracts and decentralized applications.',
};

// Deterministic-ish pseudo random per id so fixture series look stable across calls within a process.
function rand(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff);
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

function buildSpark(id: string, price: number): number[] {
  const r = rand(hashId(id));
  return Array.from({ length: 24 }, () => price * (0.97 + r() * 0.06));
}

function toInstrument(s: Seed, live: Record<string, number>): Instrument {
  const price = live[s.id];
  return {
    id: s.id,
    name: s.name,
    symbol: `${s.sym}/USD`,
    category: s.cat,
    price,
    base: price / (1 + s.chg24h / 100),
    dp: decimalsFor(price),
    spark: buildSpark(s.id, price),
    marketCap: s.cap,
    marketCapRank: s.rank,
    volume24h: s.cap * 0.08,
    high24h: price * 1.03,
    low24h: price * 0.97,
    ath: price * 1.6,
    athChangePct: -37.5,
    circulatingSupply: s.cap / price,
    logoUrl: `https://assets.coingecko.com/coins/images/${s.rank}/large/${s.id}.png`,
  };
}

function synthBars(id: string, range: Range, live: Record<string, number>): OhlcBar[] {
  const r = rand(hashId(id) ^ range.length);
  const n = range === '1D' ? 24 : range === '1W' ? 28 : range === '1M' ? 30 : 52;
  const base = live[id] ?? 100;
  const now = Date.now();
  const stepMs = (RANGE_DAYS[range] * 86400000) / n;
  let c = base * 0.9;
  return Array.from({ length: n }, (_, i) => {
    const o = c;
    c = o * (0.985 + r() * 0.03);
    const h = Math.max(o, c) * (1 + r() * 0.01);
    const l = Math.min(o, c) * (1 - r() * 0.01);
    return { t: now - (n - i) * stepMs, o, h, l, c };
  });
}

/** Test/offline seam options. `failAll` makes every call reject so slice error/recon paths get coverage. */
export interface MockApiOptions {
  failAll?: boolean;
}

export function createMockApi(opts: MockApiOptions = {}): MarketApi {
  // Instance-local price map — each createMockApi() starts from seed prices, so test instances don't bleed.
  const live: Record<string, number> = Object.fromEntries(SEED.map((s) => [s.id, s.price]));
  const reject = () => Promise.reject(new Error('mock: forced failure'));
  return {
    getMarkets({ ids, category, perPage }) {
      if (opts.failAll) return reject();
      // A passed-but-empty ids array means "nothing to load" (matches the live seam contract).
      if (ids && ids.length === 0) return Promise.resolve([]);
      let rows = SEED;
      if (ids) rows = SEED.filter((s) => ids.includes(s.id));
      else if (category) {
        // category here is a CoinGecko slug ('layer-1', 'meme-token', ...); match by the seed's domain cat.
        const cat = SLUG_TO_CAT[category];
        rows = cat ? SEED.filter((s) => s.cat === cat) : SEED;
      } else if (perPage) rows = [...SEED].sort((a, b) => b.cap - a.cap).slice(0, perPage);
      return Promise.resolve(rows.map((s) => toInstrument(s, live)));
    },

    search(query) {
      if (opts.failAll) return reject();
      const q = query.trim().toLowerCase();
      const rows = q
        ? SEED.filter((s) => s.name.toLowerCase().includes(q) || s.sym.toLowerCase().includes(q))
        : SEED;
      return Promise.resolve(
        rows.map((s) => ({
          id: s.id,
          name: s.name,
          symbol: s.sym,
          rank: s.rank,
          thumb: `https://assets.coingecko.com/coins/images/${s.rank}/thumb/${s.id}.png`,
        })),
      );
    },

    getCandles(id, range) {
      if (opts.failAll) return reject();
      return Promise.resolve(synthBars(id, range, live));
    },

    getHistory(id, range) {
      if (opts.failAll) return reject();
      const bars = synthBars(id, range, live);
      return Promise.resolve({ closes: bars.map((b) => b.c), volumes: bars.map((b) => b.h * 1000), times: bars.map((b) => b.t) });
    },

    getDetail(id) {
      if (opts.failAll) return reject();
      const s = SEED.find((x) => x.id === id);
      return Promise.resolve({
        description: DESC[id] ?? `${s?.name ?? id} is a crypto asset tracked on MyWatchlist.`,
        category: s?.cat ?? 'other',
      });
    },

    subscribe(onTick) {
      const t = setInterval(() => {
        for (const s of SEED) {
          const d = (Math.random() - 0.5) * 0.004; // ±0.2% drift
          live[s.id] = live[s.id] * (1 + d);
        }
        onTick();
      }, 5000);
      return () => clearInterval(t);
    },
  };
}
