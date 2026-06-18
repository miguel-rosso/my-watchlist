import { useCallback, useEffect, useMemo } from 'react';

import { NEWS } from '@/data/news';
import { useStrings } from '@/i18n/use-strings';
import type { Strings } from '@/i18n/strings';
import type { CryptoCategory } from '@/models/domain/instrument';
import { aboutFor } from '@/utils/about-copy';
import { useAlertFor } from '@/state/hooks/use-alerts';
import { useFavoritesActions, useIsFav } from '@/state/hooks/use-favorites';
import { useDetailError, useFlashDir, useInstrument, useMarketActions } from '@/state/hooks/use-market';
import { useChartType, useRange, useUiActions } from '@/state/hooks/use-ui';
import { useIsWatched, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { changePct } from '@/utils/format';
import { statRows } from '@/utils/instrument-display';

const CAT_LABEL: Record<CryptoCategory, keyof Strings> = {
  layer1: 'catLayer1',
  defi: 'catDefi',
  stablecoin: 'catStablecoin',
  meme: 'catMeme',
  exchange: 'catExchange',
  other: 'catOther',
};

// Detail ViewModel: resolves the instrument by id; lazily loads per-range candles/history/about via
// loadDetail; derives stats, category label and "about" copy. Crypto trades 24/7 → openLabel is fixed.
export function useDetailViewModel(id: string) {
  const instrument = useInstrument(id);
  const flashDir = useFlashDir(id);
  const isFav = useIsFav(id);
  const isWatched = useIsWatched(id);
  const alert = useAlertFor(id);
  const range = useRange();
  const chartType = useChartType();
  const chartError = useDetailError(id, range);
  const { t, locale, lang } = useStrings();

  const { setRange, setChartType, openAlertSheet } = useUiActions();
  const { loadDetail } = useMarketActions();
  const { toggleFav } = useFavoritesActions();
  const { toggleWatch } = useWatchlistActions();

  // Lazy-load the per-range series + about/category on mount and whenever the range changes.
  useEffect(() => {
    if (id) loadDetail(id, range);
  }, [id, range, loadDetail]);

  const chg = instrument ? changePct(instrument) : 0;
  const series = instrument?.history?.[range];
  // Loading only while the series is genuinely pending; a fetch error stops the spinner and shows retry.
  const loading = !series && !chartError;
  const retry = useCallback(() => loadDetail(id, range), [id, range, loadDetail]);
  const category = instrument?.category;
  // CoinGecko descriptions are English-only (we read description.en), so only prefer the API copy in EN;
  // ES (and any other locale) gets the localized per-category fallback instead of an English paragraph.
  const about = instrument
    ? lang === 'en' && instrument.description
      ? instrument.description
      : aboutFor(category!, t)
    : '';
  const categoryLabel = category ? t[CAT_LABEL[category]] : '';
  const openLabel = t.market24;

  const stats = useMemo(
    () =>
      instrument
        ? statRows(instrument, {
            rank: t.rank,
            marketCap: t.marketCap,
            volume: t.volume,
            high24h: t.high24h,
            low24h: t.low24h,
            ath: t.ath,
            supply: t.supply,
          })
        : [],
    [instrument, t],
  );

  return {
    t,
    locale,
    lang,
    news: NEWS[lang],
    instrument,
    chg,
    up: chg >= 0,
    series,
    loading,
    chartError,
    retry,
    range,
    chartType,
    isFav,
    isWatched,
    alert,
    flashDir,
    about,
    categoryLabel,
    openLabel,
    stats,
    setRange,
    setChartType,
    openAlertSheet,
    toggleFav,
    toggleWatch,
  };
}
