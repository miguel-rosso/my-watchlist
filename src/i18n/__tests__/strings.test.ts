import { T } from '@/i18n/strings';

// Layer: pure data. Both languages must declare EXACTLY the same keys, and the new crypto
// keys must be present and non-empty.
describe('i18n strings', () => {
  const NEW_KEYS = [
    'catLayer1', 'catDefi', 'catStablecoin', 'catMeme', 'catExchange', 'catOther',
    'rank', 'marketCap', 'high24h', 'low24h', 'ath', 'supply',
    'aboutLayer1', 'aboutDefi', 'aboutStablecoin', 'aboutMeme', 'aboutExchange', 'aboutOther',
  ] as const;

  it('declares the new crypto keys in both languages', () => {
    for (const k of NEW_KEYS) {
      expect(T.en[k]).toBeTruthy();
      expect(T.es[k]).toBeTruthy();
    }
  });

  it('keeps en and es key sets identical', () => {
    expect(Object.keys(T.en).sort()).toEqual(Object.keys(T.es).sort());
  });
});
