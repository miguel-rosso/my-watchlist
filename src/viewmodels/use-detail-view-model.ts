import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { InstrumentType } from '@/models/domain/instrument';
import { aboutFor } from '@/services/market/about-copy';
import { useAlertFor } from '@/state/hooks/use-alerts';
import { useFavoritesActions, useIsFav } from '@/state/hooks/use-favorites';
import { useFlashDir, useInstrument } from '@/state/hooks/use-market';
import { useChartType, useRange, useUiActions } from '@/state/hooks/use-ui';
import { useIsWatched, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { changePct } from '@/utils/format';
import { statRows } from '@/utils/instrument-display';

const TYPE_LABEL: Record<InstrumentType, keyof ReturnType<typeof useStrings>['t']> = {
  crypto: 'tCrypto',
  stock: 'tEquity',
  forex: 'tForex',
  commodity: 'tCommodity',
  index: 'tIndex',
};

// Detail ViewModel: resolves the instrument by id; derives series (by range), stats, "about" copy,
// type/market labels, and fav/watch/alert state.
export function useDetailViewModel(id: string) {
  const instrument = useInstrument(id);
  const flashDir = useFlashDir(id);
  const isFav = useIsFav(id);
  const isWatched = useIsWatched(id);
  const alert = useAlertFor(id);
  const range = useRange();
  const chartType = useChartType();
  const { t, locale, lang } = useStrings();

  const { setRange, setChartType, openAlertSheet } = useUiActions();
  const { toggleFav } = useFavoritesActions();
  const { toggleWatch } = useWatchlistActions();

  const chg = instrument ? changePct(instrument) : 0;
  const series = instrument ? instrument.history[range] : [];
  const about = instrument ? aboutFor(instrument) : '';
  const typeLabel = instrument ? t[TYPE_LABEL[instrument.type]] : '';
  const openLabel = instrument
    ? instrument.type === 'crypto'
      ? t.market24
      : instrument.type === 'forex'
        ? t.fxOpen
        : t.marketOpen
    : '';

  const stats = useMemo(
    () =>
      instrument
        ? statRows(instrument, {
            open: t.open,
            dayHigh: t.dayHigh,
            dayLow: t.dayLow,
            wHigh: t.wHigh,
            wLow: t.wLow,
            volume: t.volume,
          })
        : [],
    [instrument, t],
  );

  return {
    t,
    locale,
    lang,
    instrument,
    chg,
    up: chg >= 0,
    series,
    range,
    chartType,
    isFav,
    isWatched,
    alert,
    flashDir,
    about,
    typeLabel,
    openLabel,
    stats,
    setRange,
    setChartType,
    openAlertSheet,
    toggleFav,
    toggleWatch,
  };
}
