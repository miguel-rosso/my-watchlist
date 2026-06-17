import { buildHeatmap, statRows } from '@/utils/instrument-display';
import type { Instrument } from '@/models/domain/instrument';

const sample: Instrument = {
  id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1',
  price: 65000, base: 64000, dp: 2, spark: [1, 2, 3],
  marketCap: 1.28e12, marketCapRank: 1, volume24h: 4.2e10,
  high24h: 66000, low24h: 63000, ath: 73000, athChangePct: -11,
  circulatingSupply: 1.97e7, logoUrl: 'https://x/btc.png',
};

// 18-item fixture — span logic requires >= 8, test asserts length=18.
function makeItem(id: string, name: string, symbol: string, price: number, base: number): Instrument {
  return {
    id, name, symbol, category: 'layer1', price, base, dp: 2, spark: [],
    marketCap: 1e9, marketCapRank: 1, volume24h: 1e8,
    high24h: price * 1.01, low24h: price * 0.99, ath: price * 1.5, athChangePct: -10,
    circulatingSupply: 1e7, logoUrl: '',
  };
}

const eighteen: Instrument[] = [
  makeItem('btc', 'Bitcoin', 'BTC/USD', 67234.18, 65658.01),
  makeItem('eth', 'Ethereum', 'ETH/USD', 3512.66, 3471.71),
  makeItem('sol', 'Solana', 'SOL/USD', 164.92, 170.05),
  makeItem('xrp', 'Ripple', 'XRP/USD', 0.6218, 0.6309),
  makeItem('ada', 'Cardano', 'ADA/USD', 0.4531, 0.4492),
  makeItem('doge', 'Dogecoin', 'DOGE/USD', 0.1624, 0.1550),
  makeItem('aapl', 'Apple', 'AAPL', 212.49, 210.95),
  makeItem('tsla', 'Tesla', 'TSLA', 245.1, 249.89),
  makeItem('nvda', 'Nvidia', 'NVDA', 126.57, 121.91),
  makeItem('msft', 'Microsoft', 'MSFT', 445.3, 443.48),
  makeItem('amzn', 'Amazon', 'AMZN', 185.07, 182.74),
  makeItem('googl', 'Alphabet', 'GOOGL', 178.22, 179.26),
  makeItem('eurusd', 'Euro / Dollar', 'EUR/USD', 1.0851, 1.0838),
  makeItem('gbpusd', 'Pound / Dollar', 'GBP/USD', 1.2723, 1.2750),
  makeItem('usdjpy', 'Dollar / Yen', 'USD/JPY', 157.34, 156.81),
  makeItem('xau', 'Gold', 'XAU/USD', 2331.4, 2316.08),
  makeItem('brent', 'Brent Crude', 'BRENT', 82.46, 83.24),
  makeItem('spx', 'S&P 500', 'SPX', 5471.1, 5455.79),
];

// Layer: pure util (no RN environment). Verifies the display-model builders.
describe('instrument-display', () => {
  it('buildHeatmap marks span=2 on the top 2 movers when there are >= 8 assets', () => {
    const tiles = buildHeatmap(eighteen);
    expect(tiles.length).toBe(18);
    expect(tiles[0].span).toBe(2);
    expect(tiles[1].span).toBe(2);
    expect(tiles[2].span).toBe(1);
    expect(tiles[0].chgFmt).toMatch(/%$/);
  });

  it('statRows builds the crypto stat rows in order (rank first, ATH with drawdown, supply with ticker)', () => {
    const labels = {
      rank: 'Rank', marketCap: 'Market cap', volume: 'Volume', high24h: '24h high',
      low24h: '24h low', ath: 'ATH', supply: 'Supply',
    };
    const rows = statRows(sample, labels);
    expect(rows.map((r) => r.l)).toEqual([
      'Rank', 'Market cap', 'Volume', '24h high', '24h low', 'ATH', 'Supply',
    ]);
    expect(rows[0].v).toBe('#1'); // marketCapRank
    expect(rows[1].v).toBe('1.28T'); // fmtBig Trillion tier
    expect(rows[2].v).toBe('42.00B'); // fmtBig volume24h
    expect(rows[3].v).toBe('66,000.00'); // fmtNum high24h @ dp=2
    expect(rows[4].v).toBe('63,000.00'); // fmtNum low24h @ dp=2
    expect(rows[5].v).toBe('73,000.00 (-11.00%)'); // ATH paired with drawdown
    expect(rows[6].v).toBe('19.70M BTC'); // supply with base ticker
  });

  it('statRows omits the rank row when marketCapRank is the 0 sentinel (unranked coin)', () => {
    const labels = { rank: 'Rank', marketCap: 'Market cap', volume: 'Volume', high24h: '24h high', low24h: '24h low', ath: 'ATH', supply: 'Supply' };
    const rows = statRows({ ...sample, marketCapRank: 0 }, labels);
    expect(rows.map((r) => r.l)).not.toContain('Rank');
  });
});
