import type { CryptoCategory } from '@/models/domain/instrument';
import type { Strings } from '@/i18n/strings';

const ABOUT_KEY: Record<CryptoCategory, keyof Strings> = {
  layer1: 'aboutLayer1',
  defi: 'aboutDefi',
  stablecoin: 'aboutStablecoin',
  meme: 'aboutMeme',
  exchange: 'aboutExchange',
  other: 'aboutOther',
};

/** Per-category fallback "About" copy when the instrument has no description yet. */
export function aboutFor(category: CryptoCategory, t: Strings): string {
  return t[ABOUT_KEY[category]];
}
