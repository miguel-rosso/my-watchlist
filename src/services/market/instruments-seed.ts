/**
 * Seed data + deterministic price-history generator. Ported verbatim from the
 * prototype's buildInstruments(). The PRNG is seeded so charts are stable across
 * runs (good for fixtures/tests). Swap for a real feed in market-api.ts.
 */
import type { Instrument, InstrumentType, Range } from '@/models/domain/instrument';

// [id, name, symbol, type, price, %change, decimals]
const RAW: [string, string, string, InstrumentType, number, number, number][] = [
  ['btc', 'Bitcoin', 'BTC/USD', 'crypto', 67234.18, 2.41, 2],
  ['eth', 'Ethereum', 'ETH/USD', 'crypto', 3512.66, 1.18, 2],
  ['sol', 'Solana', 'SOL/USD', 'crypto', 164.92, -3.02, 2],
  ['xrp', 'Ripple', 'XRP/USD', 'crypto', 0.6218, -1.44, 4],
  ['ada', 'Cardano', 'ADA/USD', 'crypto', 0.4531, 0.86, 4],
  ['doge', 'Dogecoin', 'DOGE/USD', 'crypto', 0.1624, 4.77, 4],
  ['aapl', 'Apple', 'AAPL', 'stock', 212.49, 0.73, 2],
  ['tsla', 'Tesla', 'TSLA', 'stock', 245.1, -1.92, 2],
  ['nvda', 'Nvidia', 'NVDA', 'stock', 126.57, 3.84, 2],
  ['msft', 'Microsoft', 'MSFT', 'stock', 445.3, 0.41, 2],
  ['amzn', 'Amazon', 'AMZN', 'stock', 185.07, 1.27, 2],
  ['googl', 'Alphabet', 'GOOGL', 'stock', 178.22, -0.58, 2],
  ['eurusd', 'Euro / Dollar', 'EUR/USD', 'forex', 1.0851, 0.12, 4],
  ['gbpusd', 'Pound / Dollar', 'GBP/USD', 'forex', 1.2723, -0.21, 4],
  ['usdjpy', 'Dollar / Yen', 'USD/JPY', 'forex', 157.34, 0.34, 2],
  ['xau', 'Gold', 'XAU/USD', 'commodity', 2331.4, 0.66, 2],
  ['brent', 'Brent Crude', 'BRENT', 'commodity', 82.46, -0.94, 2],
  ['spx', 'S&P 500', 'SPX', 'index', 5471.1, 0.28, 2],
];

export function buildInstruments(): Instrument[] {
  // seeded LCG so history is deterministic
  const rnd = ((s) => () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  })(20260615);
  const walk = (end: number, vol: number, n: number) => {
    const o = new Array<number>(n);
    o[n - 1] = end;
    for (let i = n - 2; i >= 0; i--) o[i] = o[i + 1] * (1 - (rnd() - 0.47) * vol);
    return o;
  };
  return RAW.map(([id, name, symbol, type, price, chg, dp]) => {
    const base = price / (1 + chg / 100);
    const history: Record<Range, number[]> = {
      '1D': walk(price, 0.012, 32),
      '1W': walk(price, 0.03, 34),
      '1M': walk(price, 0.05, 30),
      '1Y': walk(price, 0.09, 52),
    };
    return { id, name, symbol, type, price, base, dp, spark: history['1D'].slice(-24), history };
  });
}

/** Per-asset "About" copy + per-type fallbacks (from the prototype). */
export const ABOUT: Record<string, string> = {
  btc: 'Bitcoin is the first decentralized digital currency, secured by a global network and capped at 21 million coins.',
  eth: 'Ethereum is a programmable blockchain powering smart contracts, DeFi and most on-chain applications.',
  sol: 'Solana is a high-throughput blockchain known for low fees and fast settlement across consumer and DeFi apps.',
  aapl: 'Apple Inc. designs consumer electronics, software and services, including iPhone, Mac and a growing services segment.',
  tsla: 'Tesla designs and manufactures electric vehicles, energy storage and solar products at global scale.',
  nvda: 'NVIDIA designs GPUs and accelerated-computing platforms powering AI, data centers and gaming worldwide.',
  msft: 'Microsoft builds software, cloud (Azure) and productivity platforms serving consumers and enterprises.',
  eurusd: 'EUR/USD is the most traded currency pair, reflecting the value of the euro against the US dollar.',
  xau: 'Gold is a precious-metal store of value, widely held as a hedge against inflation and uncertainty.',
};

export const ABOUT_FALLBACK: Record<InstrumentType, string> = {
  crypto: 'A digital asset traded on global cryptocurrency markets, available to trade around the clock.',
  stock: 'A publicly listed equity traded on major exchanges during regular market hours.',
  forex: 'A major foreign-exchange pair traded across global currency markets.',
  commodity: 'A globally traded commodity whose price reflects supply, demand and macro conditions.',
  index: 'A market index tracking the performance of a basket of leading companies.',
};

export function aboutFor(x: Pick<Instrument, 'id' | 'type'>): string {
  return ABOUT[x.id] ?? ABOUT_FALLBACK[x.type];
}

/** Static news placeholders used on watchlist + detail. `img` is a tint color. */
export const NEWS: { src: string; title: string; time: string; img: string }[] = [
  { src: 'Bloomberg', title: 'Bitcoin steadies above $67K as spot ETF inflows accelerate', time: '12m', img: '#f7931a' },
  { src: 'Reuters', title: 'Nvidia extends rally on resilient AI chip demand outlook', time: '34m', img: '#76b900' },
  { src: 'Financial Times', title: 'Euro firms versus dollar ahead of key ECB decision', time: '1h', img: '#3a5fcc' },
  { src: 'CNBC', title: 'Gold hovers near record high as Treasury yields slip', time: '2h', img: '#d4af37' },
  { src: 'WSJ', title: 'Tech megacaps lead S&P 500 to a fresh closing high', time: '3h', img: '#1f6feb' },
  { src: 'The Block', title: 'Solana network activity climbs to a yearly peak', time: '4h', img: '#9945ff' },
];
