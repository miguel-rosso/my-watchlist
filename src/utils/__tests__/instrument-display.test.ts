import { buildInstruments } from '@/services/market/instruments-seed';
import { buildHeatmap, statRows } from '@/utils/instrument-display';
import type { Instrument } from '@/models/domain/instrument';

const sample: Instrument = {
  id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1',
  price: 65000, base: 64000, dp: 2, spark: [1, 2, 3],
  marketCap: 1.28e12, marketCapRank: 1, volume24h: 4.2e10,
  high24h: 66000, low24h: 63000, ath: 73000, athChangePct: -11,
  circulatingSupply: 1.97e7, logoUrl: 'https://x/btc.png',
};

// Layer: pure util (no RN environment). Verifies the display-model builders.
describe('instrument-display', () => {
  it('buildHeatmap marks span=2 on the top 2 movers when there are >= 8 assets', () => {
    const tiles = buildHeatmap(buildInstruments());
    expect(tiles.length).toBe(18);
    expect(tiles[0].span).toBe(2);
    expect(tiles[1].span).toBe(2);
    expect(tiles[2].span).toBe(1);
    expect(tiles[0].chgFmt).toMatch(/%$/);
  });

  it('statRows builds the six crypto stat rows in order', () => {
    const labels = {
      marketCap: 'Market cap', volume: 'Volume', high24h: '24h high',
      low24h: '24h low', ath: 'ATH', supply: 'Supply',
    };
    const rows = statRows(sample, labels);
    expect(rows.map((r) => r.l)).toEqual([
      'Market cap', 'Volume', '24h high', '24h low', 'ATH', 'Supply',
    ]);
    expect(rows[0].v).toBe('1280.00B'); // fmtBig caps at B (no T tier)
    expect(rows[1].v).toBe('42.00B'); // fmtBig volume24h
    expect(rows[2].v).toBe('66,000.00'); // fmtNum high24h @ dp=2
    expect(rows[3].v).toBe('63,000.00'); // fmtNum low24h @ dp=2
    expect(rows[4].v).toBe('73,000.00'); // fmtNum ath @ dp=2
    expect(rows[5].v).toBe('19.70M'); // fmtBig circulatingSupply
  });
});
