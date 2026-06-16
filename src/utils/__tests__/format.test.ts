import { buildInstruments } from '@/services/market/instruments-seed';
import { buildHeatmap, changePct, fmtBig, fmtPct, monogram, sortIds } from '@/utils/format';

// Capa: util puro. Sin entorno RN. Se prueba la matemática/formato verbatim del
// prototipo, que alimenta toda la app.
describe('format', () => {
  it('changePct calcula el % vs base', () => {
    expect(changePct({ price: 110, base: 100 })).toBeCloseTo(10);
    expect(changePct({ price: 90, base: 100 })).toBeCloseTo(-10);
  });

  it('fmtPct antepone signo y fija 2 decimales', () => {
    expect(fmtPct(2.41)).toBe('+2.41%');
    expect(fmtPct(-3.02)).toBe('-3.02%');
    expect(fmtPct(0)).toBe('+0.00%');
  });

  it('fmtBig abrevia con sufijos B/M/K', () => {
    expect(fmtBig(1.5e9)).toBe('1.50B');
    expect(fmtBig(2.5e6)).toBe('2.50M');
    expect(fmtBig(7800)).toBe('7.8K');
    expect(fmtBig(500)).toBe('500');
  });

  it('monogram quita el lado /quote de un par y corta a 4', () => {
    expect(monogram({ symbol: 'BTC/USD' })).toBe('BTC');
    expect(monogram({ symbol: 'AAPL' })).toBe('AAPL');
    expect(monogram({ symbol: 'GOOGL' })).toBe('GOOG');
  });

  it('sortIds ordena por nombre; desc=A→Z, asc lo invierte (semántica del prototipo)', () => {
    const list = buildInstruments();
    const byId = (id: string) => list.find((x) => x.id === id);
    const ids = ['btc', 'eth', 'aapl'];
    // El comparador base produce el orden "desc"; dir 'asc' lo invierte.
    const desc = sortIds(ids, byId, 'name', 'desc');
    const namesDesc = desc.map((id) => byId(id)!.name);
    expect(namesDesc).toEqual([...namesDesc].sort((a, b) => a.localeCompare(b)));
    const asc = sortIds(ids, byId, 'name', 'asc');
    expect(asc).toEqual([...desc].reverse());
  });

  it('buildHeatmap marca span=2 en los 2 mayores cuando hay >= 8 activos', () => {
    const tiles = buildHeatmap(buildInstruments());
    expect(tiles.length).toBe(18);
    expect(tiles[0].span).toBe(2);
    expect(tiles[1].span).toBe(2);
    expect(tiles[2].span).toBe(1);
    expect(tiles[0].chgFmt).toMatch(/%$/);
  });
});
