import type { Lang } from '@/i18n/strings';

/** Static crypto news placeholders (bilingual) used on watchlist + detail. `image` is a real thumbnail
 *  URL; `img` is a per-asset brand tint kept as the load/fallback colour behind it. Titles are
 *  price-agnostic on purpose: they render next to live prices, so a baked-in figure ages badly. Source
 *  names are proper nouns kept as-is in both locales. */
export interface NewsItem {
  src: string;
  title: string;
  time: string;
  img: string;
  image: string;
}

// Shared thumbnail URLs (locale-agnostic) so the en/es arrays stay in sync.
const IMG = {
  btc: 'https://images.unsplash.com/photo-1518546305927-5a555bb7020d?w=160&q=80',
  eth: 'https://images.unsplash.com/photo-1622630998477-20aa696ecb05?w=160&q=80',
  stable: 'https://images.unsplash.com/photo-1640340434855-6084b1f4901c?w=160&q=80',
  sol: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=160&q=80',
  doge: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=160&q=80',
  bnb: 'https://images.unsplash.com/photo-1516245834210-c4c142787335?w=160&q=80',
} as const;

export const NEWS: Record<Lang, NewsItem[]> = {
  en: [
    { src: 'Bloomberg', title: 'Bitcoin steadies as spot ETF inflows accelerate', time: '12m', img: '#f7931a', image: IMG.btc },
    { src: 'The Block', title: 'Ethereum staking yield ticks up as the validator queue clears', time: '34m', img: '#627eea', image: IMG.eth },
    { src: 'CoinDesk', title: 'Stablecoin supply hits a new high as on-chain settlement grows', time: '1h', img: '#2775ca', image: IMG.stable },
    { src: 'Decrypt', title: 'Solana DEX volume sets a fresh quarterly record', time: '2h', img: '#9945ff', image: IMG.sol },
    { src: 'Cointelegraph', title: 'Dogecoin leads the majors higher on a risk-on day', time: '3h', img: '#c2a633', image: IMG.doge },
    { src: 'CoinDesk', title: 'BNB climbs as exchange-token demand picks up', time: '4h', img: '#f3ba2f', image: IMG.bnb },
  ],
  es: [
    { src: 'Bloomberg', title: 'Bitcoin se estabiliza mientras se aceleran las entradas en los ETF al contado', time: '12 min', img: '#f7931a', image: IMG.btc },
    { src: 'The Block', title: 'El rendimiento del staking de Ethereum sube al despejarse la cola de validadores', time: '34 min', img: '#627eea', image: IMG.eth },
    { src: 'CoinDesk', title: 'La oferta de stablecoins marca un máximo con el auge de la liquidación on-chain', time: '1 h', img: '#2775ca', image: IMG.stable },
    { src: 'Decrypt', title: 'El volumen en los DEX de Solana marca un récord trimestral', time: '2 h', img: '#9945ff', image: IMG.sol },
    { src: 'Cointelegraph', title: 'Dogecoin lidera la subida de las grandes en un día de apetito por el riesgo', time: '3 h', img: '#c2a633', image: IMG.doge },
    { src: 'CoinDesk', title: 'BNB sube al repuntar la demanda de tokens de exchange', time: '4 h', img: '#f3ba2f', image: IMG.bnb },
  ],
};
