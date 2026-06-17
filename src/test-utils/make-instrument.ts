import type { Instrument } from '@/models/domain/instrument';

/** Builds a full Instrument with sensible defaults; `partial` overrides any field. `id` and `name` are required. */
export function makeInstrument(partial: Partial<Instrument> & Pick<Instrument, 'id' | 'name'>): Instrument {
  return {
    symbol: `${partial.id.toUpperCase()}/USD`,
    category: 'layer1',
    price: 100,
    base: 99,
    dp: 2,
    spark: [1, 2, 3],
    marketCap: 1e9,
    marketCapRank: 1,
    volume24h: 1e8,
    high24h: 101,
    low24h: 98,
    ath: 200,
    athChangePct: -10,
    circulatingSupply: 1e7,
    logoUrl: 'https://x/logo.png',
    ...partial,
  };
}
