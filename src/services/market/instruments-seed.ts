/**
 * Seed data + deterministic price-history generator. Ported verbatim from the prototype's buildInstruments(). The PRNG
 * is seeded so charts are stable across runs (good for fixtures/tests). Swap for a real feed in market-api.ts.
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
