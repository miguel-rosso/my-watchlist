import type { Instrument } from '@/models/domain/instrument';
import { changePct, decimalsFor, fmtBig, fmtPct, monogram, sortIds } from '@/utils/format';

// Layer: pure util. No RN environment. Tests the verbatim math/formatting from the
// prototype, which feeds the whole app.
describe('format', () => {
  it('changePct computes the % vs base', () => {
    expect(changePct({ price: 110, base: 100 })).toBeCloseTo(10);
    expect(changePct({ price: 90, base: 100 })).toBeCloseTo(-10);
  });

  it('fmtPct prepends sign and fixes 2 decimals', () => {
    expect(fmtPct(2.41)).toBe('+2.41%');
    expect(fmtPct(-3.02)).toBe('-3.02%');
    expect(fmtPct(0)).toBe('+0.00%');
  });

  it('fmtBig abbreviates with T/B/M/K suffixes', () => {
    expect(fmtBig(1.33e12)).toBe('1.33T'); // BTC-scale market cap
    expect(fmtBig(589e12)).toBe('589.00T'); // SHIB-scale supply
    expect(fmtBig(1.5e9)).toBe('1.50B');
    expect(fmtBig(2.5e6)).toBe('2.50M');
    expect(fmtBig(7800)).toBe('7.8K');
    expect(fmtBig(500)).toBe('500');
  });

  it('monogram strips the /quote side of a pair and truncates to 4', () => {
    expect(monogram({ symbol: 'BTC/USD' })).toBe('BTC');
    expect(monogram({ symbol: 'AAPL' })).toBe('AAPL');
    expect(monogram({ symbol: 'GOOGL' })).toBe('GOOG');
  });

  it('sortIds sorts by name; desc=A→Z, asc reverses it (prototype semantics)', () => {
    const list: Instrument[] = [
      { id: 'btc', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1', price: 67000, base: 66000, dp: 2,
        spark: [], marketCap: 1e12, marketCapRank: 1, volume24h: 1e10, high24h: 68000, low24h: 65000,
        ath: 73000, athChangePct: -8, circulatingSupply: 1.9e7, logoUrl: '' },
      { id: 'eth', name: 'Ethereum', symbol: 'ETH/USD', category: 'layer1', price: 3500, base: 3400, dp: 2,
        spark: [], marketCap: 4e11, marketCapRank: 2, volume24h: 2e10, high24h: 3600, low24h: 3400,
        ath: 4800, athChangePct: -27, circulatingSupply: 1.2e8, logoUrl: '' },
      { id: 'aapl', name: 'Apple', symbol: 'AAPL', category: 'other', price: 212, base: 210, dp: 2,
        spark: [], marketCap: 3e12, marketCapRank: 1, volume24h: 5e9, high24h: 215, low24h: 208,
        ath: 220, athChangePct: -4, circulatingSupply: 1.5e10, logoUrl: '' },
    ];
    const byId = (id: string) => list.find((x) => x.id === id);
    const ids = ['btc', 'eth', 'aapl'];
    // The base comparator produces the "desc" order; dir 'asc' reverses it.
    const desc = sortIds(ids, byId, 'name', 'desc');
    const namesDesc = desc.map((id) => byId(id)!.name);
    expect(namesDesc).toEqual([...namesDesc].sort((a, b) => a.localeCompare(b)));
    const asc = sortIds(ids, byId, 'name', 'asc');
    expect(asc).toEqual([...desc].reverse());
  });

  it('decimalsFor picks dp by magnitude, adapting for sub-1e-6 prices', () => {
    expect(decimalsFor(65000)).toBe(2);
    expect(decimalsFor(1)).toBe(2);
    expect(decimalsFor(0.42)).toBe(4);
    expect(decimalsFor(0.01)).toBe(4);
    expect(decimalsFor(0.0099)).toBe(6);
    // Lock the adaptive slope's interior, not just the clamp endpoints (2 - floor(log10(price))).
    expect(decimalsFor(1e-4)).toBe(6);
    expect(decimalsFor(1e-5)).toBe(7);
    // Tiny prices (e.g. PEPE ~1.2e-6) keep significant figures instead of truncating to 0.000001.
    expect(decimalsFor(0.0000012)).toBe(8);
    expect(decimalsFor(0)).toBe(6);
    // Non-finite price degrades to a safe dp instead of NaN (which would throw in toLocaleString).
    expect(decimalsFor(NaN)).toBe(2);
    expect(decimalsFor(Infinity)).toBe(2);
  });
});
