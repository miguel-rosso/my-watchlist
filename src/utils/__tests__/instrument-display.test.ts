import { buildInstruments } from '@/services/market/instruments-seed';
import { buildHeatmap } from '@/utils/instrument-display';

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
});
